
const prisma = require("../config/prisma");

const getDashboardAnalytics = async (req, res) => {
  try {
    const [
      totalStudents,
      totalGroups,
      totalAssignments,
      courses,
      enrolledStudents,
      assignments,
      allGroups
    ] = await Promise.all([
      prisma.user.count({
        where: { role: "STUDENT" }
      }),

      prisma.group.count(),

      prisma.assignment.count(),

      prisma.course.findMany({
        where: {
          professorId: req.user.id
        },
        select: {
          id: true,
          name: true,
          code: true,
          _count: {
            select: {
              students: true,
              assignments: true
            }
          }
        },
        orderBy: {
          createdAt: "desc"
        }
      }),

      prisma.courseEnrollment.findMany({
        where: {
          course: {
            professorId: req.user.id
          }
        },
        select: {
          studentId: true
        },
        distinct: ["studentId"]
      }),

      prisma.assignment.findMany({
        include: {
          groups: {
            select: {
              groupId: true
            }
          },
          course: {
            include: {
              students: {
                select: {
                  studentId: true
                }
              }
            }
          },
          submissions: {
            where: {
              OR: [
                { confirmed: true },
                { submitted: true }
              ]
            },
            select: {
              groupId: true,
              studentId: true,
              confirmed: true,
              submitted: true
            }
          }
        }
      }),

      prisma.group.findMany({
        select: {
          id: true,
          members: {
            select: {
              userId: true
            }
          }
        }
      })
    ]);

    const groupMap = new Map(
      allGroups.map(group => [group.id, group])
    );

    let expectedSubmissions = 0;
    let completedSubmissions = 0;

    assignments.forEach(assignment => {
      if (assignment.submissionType === "INDIVIDUAL") {
        const students = assignment.course?.students || [];

        expectedSubmissions += students.length;

        const submittedStudentIds = new Set(
          assignment.submissions
            .filter(submission =>
              submission.groupId === null &&
              submission.submitted
            )
            .map(submission => submission.studentId)
        );

        students.forEach(enrollment => {
          if (submittedStudentIds.has(enrollment.studentId)) {
            completedSubmissions++;
          }
        });

      } else {
        const assignedGroupIds = assignment.assignToAll
          ? allGroups.map(group => group.id)
          : assignment.groups.map(group => group.groupId);

        const confirmedSubmissions = new Set(
          assignment.submissions
            .filter(submission =>
              submission.confirmed &&
              submission.groupId !== null
            )
            .map(submission =>
              `${submission.groupId}-${submission.studentId}`
            )
        );

        assignedGroupIds.forEach(groupId => {
          const group = groupMap.get(groupId);

          if (!group) return;

          expectedSubmissions += group.members.length;

          group.members.forEach(member => {
            const key = `${groupId}-${member.userId}`;

            if (confirmedSubmissions.has(key)) {
              completedSubmissions++;
            }
          });
        });
      }
    });

    const progressPercentage = expectedSubmissions
      ? Math.min(
          100,
          Math.round(
            (completedSubmissions / expectedSubmissions) * 100
          )
        )
      : 0;

    return res.status(200).json({
      totalStudents,
      totalGroups,
      totalAssignments,
      totalConfirmedSubmissions: completedSubmissions,
      expectedSubmissions,
      progressPercentage,
      totalCourses: courses.length,
      totalEnrolledStudents: enrolledStudents.length,
      courses: courses.map(course => ({
        id: course.id,
        name: course.name,
        code: course.code,
        studentCount: course._count.students,
        assignmentCount: course._count.assignments
      }))
    });

  } catch (error) {
    console.error("Dashboard analytics error:", error);

    return res.status(500).json({
      message: "Failed to get dashboard analytics"
    });
  }
};

const getIndividualAssignmentAnalytics = async (req, res) => {
  try {
    const assignmentId = Number(req.params.id);

    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return res.status(400).json({
        message: "Invalid assignment ID"
      });
    }

    const assignment = await prisma.assignment.findUnique({
      where: {
        id: assignmentId
      },
      include: {
        course: {
          include: {
            students: {
              include: {
                student: {
                  select: {
                    id: true,
                    name: true,
                    email: true
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!assignment) {
      return res.status(404).json({
        message: "Assignment not found"
      });
    }

    if (assignment.submissionType !== "INDIVIDUAL") {
      return res.status(400).json({
        message: "This is not an individual assignment"
      });
    }

    if (assignment.createdById !== req.user.id) {
      return res.status(403).json({
        message: "You are not authorized to view these analytics"
      });
    }

    const students = assignment.course?.students || [];

    const submissions = await prisma.submission.findMany({
      where: {
        assignmentId,
        groupId: null,
        submitted: true
      },
      select: {
        id: true,
        studentId: true,
        submitted: true,
        submittedAt: true,
        submissionUrl: true
      }
    });

    const submissionMap = new Map(
      submissions.map(submission => [
        submission.studentId,
        submission
      ])
    );

    const studentDetails = students.map(enrollment => {
      const student = enrollment.student;
      const submission = submissionMap.get(student.id);

      return {
        student,
        submitted: Boolean(submission),
        submittedAt: submission?.submittedAt || null,
        submissionUrl: submission?.submissionUrl || null
      };
    });

    const totalStudents = studentDetails.length;

    const submittedCount = studentDetails.filter(
      student => student.submitted
    ).length;

    const pendingCount = totalStudents - submittedCount;

    const progressPercentage = totalStudents
      ? Math.round(
          (submittedCount / totalStudents) * 100
        )
      : 0;

    return res.status(200).json({
      assignment: {
        id: assignment.id,
        title: assignment.title,
        dueDate: assignment.dueDate,
        course: assignment.course?.name || null
      },
      totalStudents,
      submittedCount,
      pendingCount,
      progressPercentage,
      students: studentDetails
    });

  } catch (error) {
    console.error("Individual assignment analytics error:", error);

    return res.status(500).json({
      message: "Failed to fetch individual assignment analytics"
    });
  }
};

module.exports = {
  getDashboardAnalytics,
  getIndividualAssignmentAnalytics
};

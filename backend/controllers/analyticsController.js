
const prisma = require("../config/prisma");



const getDashboardAnalytics = async (req, res) => {
  try {
    const totalStudents = await prisma.user.count({
      where: { role: "STUDENT" }
    });

    const totalGroups = await prisma.group.count();

    const totalAssignments = await prisma.assignment.count();

    const courses = await prisma.course.findMany({
      where: { professorId: req.user.id },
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
      }
    });

    const enrolledStudents = await prisma.courseEnrollment.findMany({
      where: {
        course: {
          professorId: req.user.id
        }
      },
      select: {
        studentId: true
      },
      distinct: ["studentId"]
    });

    const assignments = await prisma.assignment.findMany({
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
    });

    const allGroups = await prisma.group.findMany({
      select: {
        id: true,
        members: {
          select: {
            userId: true
          }
        }
      }
    });

    let expectedSubmissions = 0;
    let completedSubmissions = 0;

    assignments.forEach((assignment) => {
      if (assignment.submissionType === "INDIVIDUAL") {
        const students = assignment.course?.students || [];

        expectedSubmissions += students.length;

        students.forEach((enrollment) => {
          const submitted = assignment.submissions.some(
            (submission) =>
              submission.studentId === enrollment.studentId &&
              submission.groupId === null &&
              submission.submitted
          );

          if (submitted) completedSubmissions++;
        });
      } else {
        const assignedGroupIds = assignment.assignToAll
          ? allGroups.map((group) => group.id)
          : assignment.groups.map((group) => group.groupId);

        assignedGroupIds.forEach((groupId) => {
          const group = allGroups.find((item) => item.id === groupId);

          if (!group) return;

          expectedSubmissions += group.members.length;

          group.members.forEach((member) => {
            const confirmed = assignment.submissions.some(
              (submission) =>
                submission.groupId === groupId &&
                submission.studentId === member.userId &&
                submission.confirmed
            );

            if (confirmed) completedSubmissions++;
          });
        });
      }
    });

    const progressPercentage = expectedSubmissions
      ? Math.min(
          100,
          Math.round((completedSubmissions / expectedSubmissions) * 100)
        )
      : 0;

    res.status(200).json({
      totalStudents,
      totalGroups,
      totalAssignments,
      totalConfirmedSubmissions: completedSubmissions,
      expectedSubmissions,
      progressPercentage,
      totalCourses: courses.length,
      totalEnrolledStudents: enrolledStudents.length,
      courses: courses.map((course) => ({
        id: course.id,
        name: course.name,
        code: course.code,
        studentCount: course._count.students,
        assignmentCount: course._count.assignments
      }))
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to get dashboard analytics",
      error: error.message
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
      where: { id: assignmentId },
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

    const totalStudents = students.length;
    const submittedCount = studentDetails.filter(
      student => student.submitted
    ).length;

    const pendingCount = totalStudents - submittedCount;

    const progressPercentage = totalStudents
      ? Math.round((submittedCount / totalStudents) * 100)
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
    return res.status(500).json({
      message: "Failed to fetch individual assignment analytics",
      error: error.message
    });
  }
};

module.exports = {
  getDashboardAnalytics,
  getIndividualAssignmentAnalytics
};

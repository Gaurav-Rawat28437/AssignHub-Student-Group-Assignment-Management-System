
const prisma = require("../config/prisma");

const getDashboardAnalytics = async (req, res) => {
  try {
    const totalStudents = await prisma.user.count({
      where: { role: "STUDENT" }
    });

    const totalGroups = await prisma.group.count();

    const totalAssignments = await prisma.assignment.count();

    const totalSubmissions = await prisma.submission.count({
      where: { confirmed: true }
    });

    const totalExpectedSubmissions = await prisma.groupMember.count({
      where: {
        group: {
          assignments: {
            some: {
              assignment: {
                assignToAll: false
              }
            }
          }
        }
      }
    });

    const assignedToAllCount = await prisma.assignment.count({
      where: { assignToAll: true }
    });

    const allGroups = await prisma.group.count();

    const expectedSubmissions =
      totalExpectedSubmissions +
      (assignedToAllCount * allGroups);

    const progressPercentage = expectedSubmissions
      ? Math.round((totalSubmissions / expectedSubmissions) * 100)
      : 0;

    res.status(200).json({
      totalStudents,
      totalGroups,
      totalAssignments,
      totalConfirmedSubmissions: totalSubmissions,
      expectedSubmissions,
      progressPercentage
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

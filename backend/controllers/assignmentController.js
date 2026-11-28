
const prisma = require("../config/prisma");

const createAssignment = async (req, res) => {
  try {
    const {
      title,
      description,
      fileUrl,
      dueDate,
      assignToAll,
      groupIds,
      submissionType = "GROUP",
      courseId
    } = req.body;

    if (!title || !description || !fileUrl || !dueDate) {
      return res.status(400).json({
        message: "All assignment fields are required"
      });
    }

    if (!["GROUP", "INDIVIDUAL"].includes(submissionType)) {
      return res.status(400).json({
        message: "Invalid submission type"
      });
    }

    const dueDateValue = new Date(dueDate);

    if (
      Number.isNaN(dueDateValue.getTime()) ||
      dueDateValue <= new Date()
    ) {
      return res.status(400).json({
        message: "Due date must be in the future"
      });
    }

    let selectedGroupIds = [];
    let selectedCourseId = null;

    if (courseId !== undefined && courseId !== null && courseId !== "") {
      selectedCourseId = Number(courseId);

      if (!Number.isInteger(selectedCourseId) || selectedCourseId <= 0) {
        return res.status(400).json({
          message: "Invalid course ID"
        });
      }

      const course = await prisma.course.findUnique({
        where: { id: selectedCourseId },
        select: {
          id: true,
          professorId: true
        }
      });

      if (!course) {
        return res.status(404).json({
          message: "Course not found"
        });
      }

      if (course.professorId !== req.user.id) {
        return res.status(403).json({
          message: "You are not authorized to create assignments for this course"
        });
      }
    }

    if (submissionType === "INDIVIDUAL") {
      if (!selectedCourseId) {
        return res.status(400).json({
          message: "Course ID is required for individual assignments"
        });
      }
    } else if (assignToAll !== true) {
      if (!Array.isArray(groupIds) || groupIds.length === 0) {
        return res.status(400).json({
          message: "Select at least one group"
        });
      }

      selectedGroupIds = [...new Set(groupIds.map(Number))];

      if (
        selectedGroupIds.some(
          id => !Number.isInteger(id) || id <= 0
        )
      ) {
        return res.status(400).json({
          message: "Invalid group IDs"
        });
      }

      const groups = await prisma.group.findMany({
        where: {
          id: { in: selectedGroupIds }
        },
        select: { id: true }
      });

      if (groups.length !== selectedGroupIds.length) {
        return res.status(400).json({
          message: "One or more groups do not exist"
        });
      }
    }

    const assignment = await prisma.assignment.create({
      data: {
        title,
        description,
        fileUrl,
        dueDate: dueDateValue,
        submissionType,
        courseId: selectedCourseId,
        assignToAll: submissionType === "GROUP" && assignToAll === true,
        createdById: req.user.id,
        groups: {
          create: selectedGroupIds.map(groupId => ({
            groupId
          }))
        }
      },
      include: {
        course: true,
        groups: {
          include: {
            group: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      }
    });

    return res.status(201).json({
      message: "Assignment created successfully",
      assignment
    });

  } catch (error) {
    return res.status(500).json({
      message: "Assignment creation failed",
      error: error.message
    });
  }
};

const getAllAssignments = async (req, res) => {
  try {
    const assignments = await prisma.assignment.findMany({
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        groups: {
          include: {
            group: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    res.status(200).json({
      message: "Assignments fetched successfully",
      count: assignments.length,
      assignments
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch assignments",
      error: error.message
    });
  }
};

const updateAssignment = async (req, res) => {
  try {
    const assignmentId = Number(req.params.id);

    const {
      title,
      description,
      fileUrl,
      dueDate,
      assignToAll,
      groupIds
    } = req.body;

    if (
      !Number.isInteger(assignmentId) ||
      assignmentId <= 0
    ) {
      return res.status(400).json({
        message: "Invalid assignment ID"
      });
    }

    if (!title || !description || !fileUrl || !dueDate) {
      return res.status(400).json({
        message: "All assignment fields are required"
      });
    }

    if (typeof assignToAll !== "boolean") {
      return res.status(400).json({
        message: "assignToAll must be true or false"
      });
    }

    const dueDateValue = new Date(dueDate);

    if (
      Number.isNaN(dueDateValue.getTime()) ||
      dueDateValue <= new Date()
    ) {
      return res.status(400).json({
        message: "Please provide a valid future due date"
      });
    }

    let selectedGroupIds = [];

    if (!assignToAll) {
      if (!Array.isArray(groupIds) || groupIds.length === 0) {
        return res.status(400).json({
          message: "Select at least one group"
        });
      }

      selectedGroupIds = [...new Set(groupIds.map(Number))];

      if (
        selectedGroupIds.some(
          id => !Number.isInteger(id) || id <= 0
        )
      ) {
        return res.status(400).json({
          message: "Invalid group IDs"
        });
      }

      const groups = await prisma.group.findMany({
        where: {
          id: { in: selectedGroupIds }
        },
        select: { id: true }
      });

      if (groups.length !== selectedGroupIds.length) {
        return res.status(400).json({
          message: "One or more groups do not exist"
        });
      }
    }

    const existingAssignment = await prisma.assignment.findUnique({
      where: { id: assignmentId }
    });

    if (!existingAssignment) {
      return res.status(404).json({
        message: "Assignment not found"
      });
    }

    const assignment = await prisma.assignment.update({
      where: { id: assignmentId },
      data: {
        title,
        description,
        fileUrl,
        dueDate: dueDateValue,
        assignToAll,
        groups: {
          deleteMany: {},
          create: selectedGroupIds.map(groupId => ({
            groupId
          }))
        }
      },
      include: {
        groups: {
          include: {
            group: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      }
    });

    res.status(200).json({
      message: "Assignment updated successfully",
      assignment
    });
  } catch (error) {
    res.status(500).json({
      message: "Assignment update failed",
      error: error.message
    });
  }
};


const getMyAssignments = async (req, res) => {
  try {
    const studentId = req.user.id;

    const studentGroups = await prisma.group.findMany({
      where: {
        members: {
          some: {
            userId: studentId
          }
        }
      },
      select: {
        id: true
      }
    });

    const groupIds = studentGroups.map((group) => group.id);

    const assignments = await prisma.assignment.findMany({
      where: {
        OR: [
          {
            submissionType: "GROUP",
            assignToAll: true
          },
          {
            submissionType: "GROUP",
            groups: {
              some: {
                group: {
                  members: {
                    some: {
                      userId: studentId
                    }
                  }
                }
              }
            }
          },
          {
            submissionType: "INDIVIDUAL",
            course: {
              students: {
                some: {
                  studentId
                }
              }
            }
          }
        ]
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        course: true,
        groups: {
          include: {
            group: {
              select: {
                id: true,
                name: true
              }
            }
          }
        },
        submissions: {
          where: {
            OR: [
              {
                studentId
              },
              {
                groupId: {
                  in: groupIds
                }
              }
            ]
          }
        }
      },
      orderBy: {
        dueDate: "asc"
      }
    });

    return res.status(200).json({
      message: "My assignments fetched successfully",
      count: assignments.length,
      assignments
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch assignments",
      error: error.message
    });
  }
};


const confirmSubmission = async (req, res) => {
  try {
    const assignmentId = Number(req.params.id);
    const groupId = Number(req.body.groupId);

    if (
      !Number.isInteger(assignmentId) ||
      assignmentId <= 0 ||
      !Number.isInteger(groupId) ||
      groupId <= 0
    ) {
      return res.status(400).json({
        message: "Valid assignment ID and group ID are required"
      });
    }

    const assignment = await prisma.assignment.findUnique({
      where: { id: assignmentId }
    });

    if (!assignment) {
      return res.status(404).json({
        message: "Assignment not found"
      });
    }

    if (assignment.submissionType !== "GROUP") {
      return res.status(400).json({
        message: "This is not a group assignment"
      });
    }

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      include: {
        members: {
          select: {
            userId: true
          }
        }
      }
    });

    if (!group) {
      return res.status(404).json({
        message: "Group not found"
      });
    }

    const isMember = group.members.some(
      member => member.userId === req.user.id
    );

    if (!isMember) {
      return res.status(403).json({
        message: "You are not a member of this group"
      });
    }

    if (!assignment.assignToAll) {
      const assignedGroup = await prisma.assignmentGroup.findUnique({
        where: {
          assignmentId_groupId: {
            assignmentId,
            groupId
          }
        }
      });

      if (!assignedGroup) {
        return res.status(403).json({
          message: "This assignment is not assigned to your group"
        });
      }
    }

    const leaderId = group.leaderId || group.createdById;

    if (req.user.id !== leaderId) {
      return res.status(403).json({
        message: "Only the group leader can acknowledge submission"
      });
    }

    const confirmedAt = new Date();

    const submissions = await prisma.$transaction(async (tx) => {
      if (!group.leaderId) {
        await tx.group.update({
          where: { id: groupId },
          data: { leaderId }
        });
      }

      return Promise.all(
        group.members.map(member =>
          tx.submission.upsert({
            where: {
              assignmentId_groupId_studentId: {
                assignmentId,
                groupId,
                studentId: member.userId
              }
            },
            update: {
              confirmed: true,
              confirmedAt
            },
            create: {
              assignmentId,
              groupId,
              studentId: member.userId,
              confirmed: true,
              confirmedAt
            }
          })
        )
      );
    });

    res.status(200).json({
      message: "Group submission acknowledged successfully",
      groupId,
      leaderId,
      confirmedMembers: submissions.length,
      submissions
    });
  } catch (error) {
    res.status(500).json({
      message: "Submission confirmation failed",
      error: error.message
    });
  }
};

const getAssignmentProgress = async (req, res) => {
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
        groups: {
          select: {
            groupId: true
          }
        }
      }
    });

    if (!assignment) {
      return res.status(404).json({
        message: "Assignment not found"
      });
    }

    const groupIds = assignment.assignToAll
      ? undefined
      : assignment.groups.map((item) => item.groupId);

    const groups = await prisma.group.findMany({
      where: groupIds ? { id: { in: groupIds } } : {},
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        },
        submissions: {
          where: {
            assignmentId
          }
        }
      }
    });

    const progress = groups.map((group) => {
      const members = group.members.map((member) => {
        const submission = group.submissions.find(
          (item) => item.studentId === member.userId
        );

        return {
          student: member.user,
          confirmed: submission?.confirmed ?? false,
          confirmedAt: submission?.confirmedAt ?? null
        };
      });

      const totalMembers = members.length;
      const confirmedCount = members.filter(
        (member) => member.confirmed
      ).length;

      return {
        groupId: group.id,
        groupName: group.name,
        totalMembers,
        confirmedCount,
        progressPercentage: totalMembers
          ? Math.round((confirmedCount / totalMembers) * 100)
          : 0,
        members
      };
    });

    res.status(200).json({
      assignment: {
        id: assignment.id,
        title: assignment.title
      },
      totalGroups: progress.length,
      totalStudents: progress.reduce(
        (total, group) => total + group.totalMembers,
        0
      ),
      totalConfirmed: progress.reduce(
        (total, group) => total + group.confirmedCount,
        0
      ),
      groups: progress
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch assignment progress",
      error: error.message
    });
  }
};

const submitIndividualAssignment = async (req, res) => {
  try {
    const assignmentId = Number(req.params.id);
    const studentId = req.user.id;
    const { fileUrl } = req.body;

    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return res.status(400).json({
        message: "Invalid assignment ID"
      });
    }

    if (typeof fileUrl !== "string" || !fileUrl.trim()) {
      return res.status(400).json({
        message: "Submission file URL is required"
      });
    }

    const assignment = await prisma.assignment.findUnique({
      where: { id: assignmentId }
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

    if (!assignment.courseId) {
      return res.status(400).json({
        message: "This assignment is not linked to a course"
      });
    }

    const enrollment = await prisma.courseEnrollment.findUnique({
      where: {
        courseId_studentId: {
          courseId: assignment.courseId,
          studentId
        }
      }
    });

    if (!enrollment) {
      return res.status(403).json({
        message: "You are not enrolled in this course"
      });
    }

    if (new Date() > assignment.dueDate) {
      return res.status(400).json({
        message: "Assignment submission deadline has passed"
      });
    }

    const existingSubmission = await prisma.submission.findFirst({
      where: {
        assignmentId,
        studentId,
        groupId: null
      }
    });

    const submission = existingSubmission
      ? await prisma.submission.update({
          where: {
            id: existingSubmission.id
          },
          data: {
            submitted: true,
            submittedAt: new Date(),
            submissionUrl: fileUrl.trim()
          }
        })
      : await prisma.submission.create({
          data: {
            assignmentId,
            studentId,
            groupId: null,
            submitted: true,
            submittedAt: new Date(),
            submissionUrl: fileUrl.trim()
          }
        });

    return res.status(200).json({
      message: "Assignment submitted successfully",
      submission
    });
  } catch (error) {
    return res.status(500).json({
      message: "Assignment submission failed",
      error: error.message
    });
  }
};

module.exports = {
  createAssignment,
  getAllAssignments,
  updateAssignment,
  getMyAssignments,
  confirmSubmission,
  getAssignmentProgress,
  submitIndividualAssignment
};

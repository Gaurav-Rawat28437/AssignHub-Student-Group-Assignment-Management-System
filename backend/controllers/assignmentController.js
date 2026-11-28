
const prisma = require("../config/prisma");


const createAssignment = async (req, res) => {
  try {
    const {
      title,
      description,
      fileUrl,
      dueDate,
      assignToAll = false,
      groupIds,
      submissionType = "GROUP",
      courseId
    } = req.body;

    const cleanTitle = typeof title === "string" ? title.trim() : "";
    const cleanDescription = typeof description === "string" ? description.trim() : "";
    const cleanFileUrl = typeof fileUrl === "string" ? fileUrl.trim() : "";

    if (!cleanTitle || !cleanDescription || !cleanFileUrl || !dueDate) {
      return res.status(400).json({
        message: "All assignment fields are required"
      });
    }

    if (cleanTitle.length < 3 || cleanTitle.length > 100) {
      return res.status(400).json({
        message: "Title must be between 3 and 100 characters"
      });
    }

    if (cleanDescription.length > 5000) {
      return res.status(400).json({
        message: "Description cannot exceed 5000 characters"
      });
    }

    let parsedUrl;

    try {
      parsedUrl = new URL(cleanFileUrl);
    } catch {
      return res.status(400).json({
        message: "Please provide a valid assignment URL"
      });
    }

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      return res.status(400).json({
        message: "Assignment URL must use HTTP or HTTPS"
      });
    }

    if (!["GROUP", "INDIVIDUAL"].includes(submissionType)) {
      return res.status(400).json({
        message: "Invalid submission type"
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

      if (assignToAll) {
        return res.status(400).json({
          message: "assignToAll is only supported for group assignments"
        });
      }
    } else if (!assignToAll) {
      if (!Array.isArray(groupIds) || groupIds.length === 0) {
        return res.status(400).json({
          message: "Select at least one group"
        });
      }

      selectedGroupIds = groupIds.map(Number);

      if (
        selectedGroupIds.some(
          id => !Number.isInteger(id) || id <= 0
        )
      ) {
        return res.status(400).json({
          message: "Invalid group IDs"
        });
      }

      if (new Set(selectedGroupIds).size !== selectedGroupIds.length) {
        return res.status(400).json({
          message: "Duplicate group IDs are not allowed"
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
        title: cleanTitle,
        description: cleanDescription,
        fileUrl: cleanFileUrl,
        dueDate: dueDateValue,
        submissionType,
        courseId: selectedCourseId,
        assignToAll: submissionType === "GROUP" && assignToAll,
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
    console.error("Create assignment error:", error);

    return res.status(500).json({
      message: "Assignment creation failed"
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
        course: {
          select: {
            id: true,
            title: true,
            code: true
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

    return res.status(200).json({
      message: "Assignments fetched successfully",
      count: assignments.length,
      assignments
    });

  } catch (error) {
    console.error("Get all assignments error:", error);

    return res.status(500).json({
      message: "Failed to fetch assignments"
    });
  }
};




const updateAssignment = async (req, res) => {
  try {
    const assignmentId = Number(req.params.id);

    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return res.status(400).json({
        message: "Invalid assignment ID"
      });
    }

    const {
      title,
      description,
      fileUrl,
      dueDate,
      assignToAll,
      groupIds
    } = req.body;

    const cleanTitle = typeof title === "string" ? title.trim() : "";
    const cleanDescription = typeof description === "string" ? description.trim() : "";
    const cleanFileUrl = typeof fileUrl === "string" ? fileUrl.trim() : "";

    if (!cleanTitle || !cleanDescription || !cleanFileUrl || !dueDate) {
      return res.status(400).json({
        message: "All assignment fields are required"
      });
    }

    if (cleanTitle.length < 3 || cleanTitle.length > 100) {
      return res.status(400).json({
        message: "Title must be between 3 and 100 characters"
      });
    }

    if (cleanDescription.length > 5000) {
      return res.status(400).json({
        message: "Description cannot exceed 5000 characters"
      });
    }

    try {
      const parsedUrl = new URL(cleanFileUrl);

      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        throw new Error("Invalid protocol");
      }
    } catch {
      return res.status(400).json({
        message: "Please provide a valid assignment URL"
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

    const existingAssignment = await prisma.assignment.findUnique({
      where: { id: assignmentId }
    });

    if (!existingAssignment) {
      return res.status(404).json({
        message: "Assignment not found"
      });
    }

    if (existingAssignment.createdById !== req.user.id) {
      return res.status(403).json({
        message: "You are not authorized to update this assignment"
      });
    }

    if (existingAssignment.submissionType === "INDIVIDUAL" && assignToAll) {
      return res.status(400).json({
        message: "assignToAll is only supported for group assignments"
      });
    }

    let selectedGroupIds = [];

    if (existingAssignment.submissionType === "GROUP" && !assignToAll) {
      if (!Array.isArray(groupIds) || groupIds.length === 0) {
        return res.status(400).json({
          message: "Select at least one group"
        });
      }

      selectedGroupIds = groupIds.map(Number);

      if (
        selectedGroupIds.some(
          id => !Number.isInteger(id) || id <= 0
        )
      ) {
        return res.status(400).json({
          message: "Invalid group IDs"
        });
      }

      if (new Set(selectedGroupIds).size !== selectedGroupIds.length) {
        return res.status(400).json({
          message: "Duplicate group IDs are not allowed"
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

    const assignment = await prisma.assignment.update({
      where: { id: assignmentId },
      data: {
        title: cleanTitle,
        description: cleanDescription,
        fileUrl: cleanFileUrl,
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

    return res.status(200).json({
      message: "Assignment updated successfully",
      assignment
    });

  } catch (error) {
    console.error("Update assignment error:", error);

    return res.status(500).json({
      message: "Assignment update failed"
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

    const groupIds = studentGroups.map(group => group.id);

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
              { studentId },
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
    console.error("Get my assignments error:", error);

    return res.status(500).json({
      message: "Failed to fetch assignments"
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

    if (new Date() > assignment.dueDate) {
      return res.status(400).json({
        message: "Assignment submission deadline has passed"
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

    if (group.members.length === 0) {
      return res.status(400).json({
        message: "Cannot confirm submission for an empty group"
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

    return res.status(200).json({
      message: "Group submission acknowledged successfully",
      groupId,
      leaderId,
      confirmedMembers: submissions.length,
      submissions
    });

  } catch (error) {
    console.error("Confirm submission error:", error);

    return res.status(500).json({
      message: "Submission confirmation failed"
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

    if (assignment.submissionType !== "GROUP") {
      return res.status(400).json({
        message: "Progress tracking is only available for group assignments"
      });
    }

    const groupIds = assignment.assignToAll
      ? undefined
      : assignment.groups.map(item => item.groupId);

    const groups = await prisma.group.findMany({
      where: groupIds
        ? { id: { in: groupIds } }
        : {},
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
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    const progress = groups.map(group => {
      const members = group.members.map(member => {
        const submission = group.submissions.find(
          item => item.studentId === member.userId
        );

        return {
          student: member.user,
          confirmed: submission?.confirmed ?? false,
          confirmedAt: submission?.confirmedAt ?? null
        };
      });

      const totalMembers = members.length;
      const confirmedCount = members.filter(
        member => member.confirmed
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

    const totalStudents = progress.reduce(
      (total, group) => total + group.totalMembers,
      0
    );

    const totalConfirmed = progress.reduce(
      (total, group) => total + group.confirmedCount,
      0
    );

    return res.status(200).json({
      assignment: {
        id: assignment.id,
        title: assignment.title
      },
      totalGroups: progress.length,
      totalStudents,
      totalConfirmed,
      progressPercentage: totalStudents
        ? Math.round((totalConfirmed / totalStudents) * 100)
        : 0,
      groups: progress
    });

  } catch (error) {
    console.error("Assignment progress error:", error);

    return res.status(500).json({
      message: "Failed to fetch assignment progress"
    });
  }
};



const submitIndividualAssignment = async (req, res) => {
  try {
    const assignmentId = Number(req.params.id);
    const studentId = req.user.id;

    const fileUrl = typeof req.body.fileUrl === "string"
      ? req.body.fileUrl.trim()
      : "";

    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return res.status(400).json({
        message: "Invalid assignment ID"
      });
    }

    if (!fileUrl) {
      return res.status(400).json({
        message: "Submission file URL is required"
      });
    }

    if (fileUrl.length > 2048) {
      return res.status(400).json({
        message: "Submission URL cannot exceed 2048 characters"
      });
    }

    try {
      const parsedUrl = new URL(fileUrl);

      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        throw new Error("Invalid protocol");
      }
    } catch {
      return res.status(400).json({
        message: "Please provide a valid HTTP or HTTPS submission URL"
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

    const submittedAt = new Date();

    const submission = existingSubmission
      ? await prisma.submission.update({
          where: {
            id: existingSubmission.id
          },
          data: {
            submitted: true,
            submittedAt,
            submissionUrl: fileUrl
          }
        })
      : await prisma.submission.create({
          data: {
            assignmentId,
            studentId,
            groupId: null,
            submitted: true,
            submittedAt,
            submissionUrl: fileUrl
          }
        });

    return res.status(200).json({
      message: "Assignment submitted successfully",
      submission
    });

  } catch (error) {
    console.error("Individual submission error:", error);

    return res.status(500).json({
      message: "Assignment submission failed"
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


const prisma = require("../config/prisma");

const createGroup = async (req, res) => {
  try {
    const name = typeof req.body.name === "string"
      ? req.body.name.trim()
      : "";

    if (!name) {
      return res.status(400).json({
        message: "Group name is required"
      });
    }

    if (name.length < 2 || name.length > 50) {
      return res.status(400).json({
        message: "Group name must be between 2 and 50 characters"
      });
    }

    const group = await prisma.group.create({
      data: {
        name,
        createdById: req.user.id,
        leaderId: req.user.id,
        members: {
          create: {
            userId: req.user.id
          }
        }
      },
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
        }
      }
    });

    return res.status(201).json({
      message: "Group created successfully",
      group
    });
  } catch (error) {
    console.error("Create group error:", error);

    return res.status(500).json({
      message: "Group creation failed"
    });
  }
};

const addMember = async (req, res) => {
  try {
    const email = typeof req.body.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";

    const groupId = Number(req.params.groupId);

    if (!Number.isInteger(groupId) || groupId <= 0) {
      return res.status(400).json({
        message: "Invalid group ID"
      });
    }

    if (!email) {
      return res.status(400).json({
        message: "Member email is required"
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      return res.status(400).json({
        message: "Please enter a valid email address"
      });
    }

    const group = await prisma.group.findFirst({
      where: {
        id: groupId,
        createdById: req.user.id
      }
    });

    if (!group) {
      return res.status(404).json({
        message: "Group not found or you are not the group creator"
      });
    }

    const user = await prisma.user.findFirst({
      where: {
        email: {
          equals: email,
          mode: "insensitive"
        }
      }
    });

    if (!user || user.role !== "STUDENT") {
      return res.status(404).json({
        message: "Student not found"
      });
    }

    const existingMember = await prisma.groupMember.findUnique({
      where: {
        userId_groupId: {
          userId: user.id,
          groupId
        }
      }
    });

    if (existingMember) {
      return res.status(409).json({
        message: "Student is already a group member"
      });
    }

    const member = await prisma.groupMember.create({
      data: {
        userId: user.id,
        groupId
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    return res.status(201).json({
      message: "Member added successfully",
      member
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "Student is already a group member"
      });
    }

    console.error("Add member error:", error);

    return res.status(500).json({
      message: "Failed to add member"
    });
  }
};

const getMyGroups = async (req, res) => {
  try {
    const groups = await prisma.group.findMany({
      where: {
        members: {
          some: {
            userId: req.user.id
          }
        }
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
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
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    return res.status(200).json({
      message: "Groups fetched successfully",
      count: groups.length,
      groups
    });
  } catch (error) {
    console.error("Get my groups error:", error);

    return res.status(500).json({
      message: "Failed to fetch groups"
    });
  }
};

const getGroupById = async (req, res) => {
  try {
    const groupId = Number(req.params.groupId);

    if (!Number.isInteger(groupId) || groupId <= 0) {
      return res.status(400).json({
        message: "Invalid group ID"
      });
    }

    const group = await prisma.group.findFirst({
      where: {
        id: groupId,
        members: {
          some: {
            userId: req.user.id
          }
        }
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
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
        }
      }
    });

    if (!group) {
      return res.status(404).json({
        message: "Group not found or you are not a member"
      });
    }

    return res.status(200).json({
      message: "Group fetched successfully",
      group
    });
  } catch (error) {
    console.error("Get group error:", error);

    return res.status(500).json({
      message: "Failed to fetch group"
    });
  }
};

const deleteGroup = async (req, res) => {
  try {
    const groupId = Number(req.params.groupId);

    if (!Number.isInteger(groupId) || groupId <= 0) {
      return res.status(400).json({
        message: "Invalid group ID"
      });
    }

    const group = await prisma.group.findFirst({
      where: {
        id: groupId,
        createdById: req.user.id
      }
    });

    if (!group) {
      return res.status(404).json({
        message: "Group not found or you are not the group creator"
      });
    }

    await prisma.$transaction([
      prisma.submission.deleteMany({
        where: { groupId }
      }),
      prisma.assignmentGroup.deleteMany({
        where: { groupId }
      }),
      prisma.groupMember.deleteMany({
        where: { groupId }
      }),
      prisma.group.delete({
        where: { id: groupId }
      })
    ]);

    return res.status(200).json({
      message: "Group deleted successfully"
    });
  } catch (error) {
    console.error("Delete group error:", error);

    return res.status(500).json({
      message: "Failed to delete group"
    });
  }
};

const getAllGroups = async (req, res) => {
  try {
    const groups = await prisma.group.findMany({
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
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
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    return res.status(200).json({
      message: "All groups fetched successfully",
      count: groups.length,
      groups
    });
  } catch (error) {
    console.error("Get all groups error:", error);

    return res.status(500).json({
      message: "Failed to fetch groups"
    });
  }
};

module.exports = {
  createGroup,
  addMember,
  getMyGroups,
  getGroupById,
  deleteGroup,
  getAllGroups
};

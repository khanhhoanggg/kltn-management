import type { Response } from "express";
import type { AuthRequest } from "../../middleware/auth.js";
import { prisma } from "../../lib/prisma.js";
import * as thesisService from "./theses.service.js";

async function getStudentIdOfUser(userId: number) {
  const s = await prisma.student.findUnique({ where: { userId } });
  return s?.id ?? null;
}

async function getLecturerIdOfUser(userId: number) {
  const l = await prisma.lecturer.findUnique({ where: { userId } });
  return l?.id ?? null;
}

export async function getAll(req: AuthRequest, res: Response) {
  try {
    const { semesterId, status, studentId, supervisorId, type } = req.query;
    const roles = req.user?.roles ?? [];
    const isAdminOrStaff = roles.some((r) =>
      ["ADMIN", "GIAO_VU", "LANH_DAO"].includes(r),
    );

    let effectiveStudentId = studentId ? Number(studentId) : undefined;
    let effectiveSupervisorId = supervisorId ? Number(supervisorId) : undefined;

    if (!isAdminOrStaff && req.user) {
      if (roles.includes("SINH_VIEN")) {
        const myStudentId = await getStudentIdOfUser(req.user.userId);
        if (!myStudentId) {
          return res.json({ success: true, data: [] });
        }
        effectiveStudentId = myStudentId;
      } else {
        const myLecturerId = await getLecturerIdOfUser(req.user.userId);
        if (!myLecturerId) {
          return res.json({ success: true, data: [] });
        }
        effectiveSupervisorId = myLecturerId;
      }
    }

    const data = await thesisService.getAllTheses({
      semesterId: semesterId ? Number(semesterId) : undefined,
      status: status as string | undefined,
      studentId: effectiveStudentId,
      supervisorId: effectiveSupervisorId,
      type: type as string | undefined,
    });

    return res.json({ success: true, data });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Lỗi lấy danh sách hồ sơ";
    return res.status(500).json({ success: false, message });
  }
}

export async function getById(req: AuthRequest, res: Response) {
  try {
    const id = Number(req.params.id);
    const data = await thesisService.getThesisById(id);

    if (!data) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy hồ sơ" });
    }

    const roles = req.user?.roles ?? [];
    const isAdminOrStaff = roles.some((r) =>
      ["ADMIN", "GIAO_VU", "LANH_DAO"].includes(r),
    );
    if (!isAdminOrStaff && req.user) {
      if (roles.includes("SINH_VIEN")) {
        const myStudentId = await getStudentIdOfUser(req.user.userId);
        if (!myStudentId || data.studentId !== myStudentId) {
          return res
            .status(403)
            .json({ success: false, message: "Bạn không có quyền xem hồ sơ này" });
        }
      } else {
        const myLecturerId = await getLecturerIdOfUser(req.user.userId);
        if (!myLecturerId || data.supervisorId !== myLecturerId) {
          const isReviewerOrCouncil = await prisma.thesis.findFirst({
            where: {
              id,
              OR: [
                { reviewerAssignment: { reviewerId: myLecturerId ?? -1 } },
                {
                  councilAssignment: {
                    council: {
                      members: { some: { lecturerId: myLecturerId ?? -1 } },
                    },
                  },
                },
              ],
            },
            select: { id: true },
          });
          if (!isReviewerOrCouncil) {
            return res
              .status(403)
              .json({ success: false, message: "Bạn không có quyền xem hồ sơ này" });
          }
        }
      }
    }

    return res.json({ success: true, data });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Lỗi lấy hồ sơ";
    return res.status(500).json({ success: false, message });
  }
}

/** SV tự đăng ký */
export async function create(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Chưa xác thực" });
    }

    const studentId = await getStudentIdOfUser(req.user.userId);
    if (!studentId) {
      return res.status(403).json({
        success: false,
        message: "Chỉ sinh viên mới được đăng ký đề tài",
      });
    }

    const { semesterId, type, title, description, fieldId, supervisorId, outlineUrl } =
      req.body;

    const data = await thesisService.createThesis(studentId, {
      semesterId: Number(semesterId),
      type,
      title,
      description,
      fieldId,
      supervisorId,
      outlineUrl,
    });

    return res.status(201).json({ success: true, data });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Lỗi đăng ký đề tài";
    return res.status(400).json({ success: false, message });
  }
}

export async function update(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Chưa xác thực" });
    }

    const id = Number(req.params.id);
    const roles = req.user.roles;
    const isStaff =
      roles.includes("ADMIN") || roles.includes("GIAO_VU");

    const studentId = isStaff
      ? null
      : await getStudentIdOfUser(req.user.userId);

    if (!isStaff && studentId === null) {
      return res.status(403).json({
        success: false,
        message: "Bạn không có quyền sửa hồ sơ này",
      });
    }

    const data = await thesisService.updateThesis(id, studentId, req.body);
    return res.json({ success: true, data });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Lỗi cập nhật hồ sơ";
    return res.status(400).json({ success: false, message });
  }
}

/** Giáo vụ set đủ điều kiện */
export async function setEligibility(req: AuthRequest, res: Response) {
  try {
    const id = Number(req.params.id);
    const { isEligible, eligibilityNote } = req.body;

    const data = await thesisService.setEligibility(id, {
      isEligible,
      eligibilityNote,
    });

    return res.json({ success: true, data });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Lỗi cập nhật điều kiện";
    return res.status(400).json({ success: false, message });
  }
}

/** Giáo vụ từ chối đề tài */
export async function rejectTopic(req: AuthRequest, res: Response) {
  try {
    const id = Number(req.params.id);
    const { reason } = req.body;

    const data = await thesisService.rejectTopic(id, reason);
    return res.json({ success: true, data });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Lỗi từ chối đề tài";
    return res.status(400).json({ success: false, message });
  }
}

/** GVHD xác nhận */
export async function confirmBySupervisor(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Chưa xác thực" });
    }

    const lecturerId = await getLecturerIdOfUser(req.user.userId);
    if (!lecturerId) {
      return res.status(403).json({
        success: false,
        message: "Chỉ giảng viên mới được xác nhận đề tài",
      });
    }

    const id = Number(req.params.id);
    const { accepted, note } = req.body;

    const data = await thesisService.confirmBySupervisor(id, lecturerId, {
      accepted,
      note,
    });

    return res.json({ success: true, data });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Lỗi xác nhận đề tài";
    return res.status(400).json({ success: false, message });
  }
}

/** Khoa giao đề tài + khóa */
export async function assignByFaculty(req: AuthRequest, res: Response) {
  try {
    const id = Number(req.params.id);
    const { supervisorId, decisionCode, decisionDate } = req.body;

    const data = await thesisService.assignByFaculty(id, {
      supervisorId: Number(supervisorId),
      decisionCode,
      decisionDate,
    });

    return res.json({ success: true, data });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Lỗi giao đề tài";
    return res.status(400).json({ success: false, message });
  }
}

export async function remove(req: AuthRequest, res: Response) {
  try {
    const id = Number(req.params.id);
    await thesisService.deleteThesis(id);
    return res.json({ success: true, message: "Đã xóa hồ sơ" });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Lỗi xóa hồ sơ";
    return res.status(400).json({ success: false, message });
  }
}

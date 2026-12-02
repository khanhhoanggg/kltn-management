import { Router } from "express";
import { authenticate } from "../../middleware/auth.js";
import { authorize } from "../../middleware/role.js";
import { validate } from "../../middleware/validate.js";
import {
  createLecturerSchema,
  updateLecturerSchema,
} from "./lecturers.schema.js";
import * as controller from "./lecturers.controller.js";

const router = Router();

// Xem: Admin, Giáo vụ, Lãnh đạo, Giảng viên, Sinh viên (để SV chọn GVHD khi đăng ký)
router.get(
  "/",
  authenticate,
  authorize("ADMIN", "GIAO_VU", "LANH_DAO", "GVHD", "SINH_VIEN"),
  controller.getAll,
);

router.get(
  "/:id",
  authenticate,
  authorize("ADMIN", "GIAO_VU", "LANH_DAO"),
  controller.getById,
);

// Tạo / sửa / xóa: Admin, Giáo vụ
router.post(
  "/",
  authenticate,
  authorize("ADMIN", "GIAO_VU"),
  validate(createLecturerSchema),
  controller.create,
);

router.put(
  "/:id",
  authenticate,
  authorize("ADMIN", "GIAO_VU"),
  validate(updateLecturerSchema),
  controller.update,
);

router.delete(
  "/:id",
  authenticate,
  authorize("ADMIN", "GIAO_VU"),
  controller.remove,
);

export default router;
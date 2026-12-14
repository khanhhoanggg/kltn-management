import { prisma } from "../../lib/prisma.js";
import type { CreateSemesterInput, UpdateSemesterInput } from "./semesters.types.js";

export async function getAllSemesters() {
  return prisma.semester.findMany({
    orderBy: { startDate: "desc" },
    include: {
      milestones: true,
      _count: { select: { theses: true } },
    },
  });
}

export async function getSemesterById(id: number) {
  return prisma.semester.findUnique({
    where: { id },
    include: {
      milestones: true,
      _count: { select: { theses: true } },
    },
  });
}

export async function getActiveSemester() {
  return prisma.semester.findFirst({
    where: { isActive: true },
    include: { milestones: true },
  });
}

export async function createSemester(input: CreateSemesterInput) {
  const name = input.name?.trim();
  const code = input.code?.trim();
  if (!name || !code) {
    throw new Error("Tên và mã học kỳ không được để trống");
  }

  const startDate = new Date(input.startDate);
  const endDate = new Date(input.endDate);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    throw new Error("Ngày bắt đầu hoặc ngày kết thúc không hợp lệ");
  }
  if (startDate >= endDate) {
    throw new Error("Ngày bắt đầu phải nhỏ hơn ngày kết thúc");
  }

  const existing = await prisma.semester.findUnique({ where: { code } });
  if (existing) {
    throw new Error(`Mã học kỳ "${code}" đã tồn tại`);
  }

  return prisma.$transaction(async (tx) => {
    if (input.isActive) {
      await tx.semester.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      });
    }

    return tx.semester.create({
      data: {
        name,
        code,
        startDate,
        endDate,
        isActive: input.isActive ?? false,
      },
    });
  });
}

export async function updateSemester(id: number, input: UpdateSemesterInput) {
  const current = await prisma.semester.findUnique({ where: { id } });
  if (!current) {
    throw new Error("Không tìm thấy học kỳ");
  }

  const startDate = input.startDate !== undefined ? new Date(input.startDate) : current.startDate;
  const endDate = input.endDate !== undefined ? new Date(input.endDate) : current.endDate;
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    throw new Error("Ngày bắt đầu hoặc ngày kết thúc không hợp lệ");
  }
  if (startDate >= endDate) {
    throw new Error("Ngày bắt đầu phải nhỏ hơn ngày kết thúc");
  }

  return prisma.$transaction(async (tx) => {
    if (input.isActive === true) {
      await tx.semester.updateMany({
        where: { isActive: true, NOT: { id } },
        data: { isActive: false },
      });
    }

    return tx.semester.update({
      where: { id },
      data: {
        ...(input.name !== undefined && { name: input.name.trim() }),
        ...(input.code !== undefined && { code: input.code.trim() }),
        ...(input.startDate !== undefined && { startDate }),
        ...(input.endDate !== undefined && { endDate }),
        ...(input.isActive !== undefined && { isActive: input.isActive }),
      },
    });
  });
}

export async function deleteSemester(id: number) {
  const semester = await prisma.semester.findUnique({
    where: { id },
    include: { _count: { select: { theses: true } } },
  });
  if (!semester) {
    throw new Error("Không tìm thấy học kỳ");
  }
  if (semester.isActive) {
    throw new Error("Không thể xóa học kỳ đang hoạt động");
  }
  if (semester._count.theses > 0) {
    throw new Error("Không thể xóa học kỳ đã có hồ sơ đề tài");
  }

  return prisma.semester.delete({ where: { id } });
}
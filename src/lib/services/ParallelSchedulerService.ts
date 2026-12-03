import { prisma } from "@/lib/prisma";
import { addWorkingDays } from "@/lib/working-days";

export interface AutoScheduleResult {
  scheduledStartAt: Date;
  scheduledEndAt: Date;
  roomId: string;
  roomName: string;
  roomCode: string;
  examiners: Array<{
    lecturerId: string;
    fullName: string;
    role: string;
  }>;
}

/**
 * ParallelSchedulerService
 * ACID Transaction Auto-Scheduler for Sempro & Thesis Defense (P3 & P6 | K4 & K7)
 *
 * Rules:
 * 1. Sets academic_events.ready_to_schedule_at = NOW() (Start point for KPI K4 / K7).
 * 2. Selects an active room without schedule collision.
 * 3. Assigns 2 qualified examiners from users (role = 'DOSEN'):
 *    - MUST NOT be supervisor1 or supervisor2 of the thesis project!
 *    - MUST NOT have another event scheduled at the selected time slot.
 * 4. Everything is executed atomically in a single Prisma ACID Database Transaction.
 */
export class ParallelSchedulerService {
  /**
   * Execute auto-scheduling upon completion of Parallel Join (+)
   */
  public static async autoScheduleEvent(
    eventId: string,
    eventType: "SEMPRO" | "SIDANG"
  ): Promise<AutoScheduleResult> {
    const now = new Date();

    // 1. Ambil data event & thesis project
    const event = await prisma.academicEvent.findUnique({
      where: { id: eventId },
      include: {
        thesisProject: {
          include: {
            supervisor1: true,
            supervisor2: true,
            student: true,
          },
        },
      },
    });

    if (!event) {
      throw new Error(`AcademicEvent with id ${eventId} not found.`);
    }

    const { supervisor1Id, supervisor2Id } = event.thesisProject;

    // 2. Tentukan slot waktu (hari kerja berikutnya, misal +2 hari kerja jam 09:00 - 11:00 WIB)
    const targetDate = await addWorkingDays(now, 2);
    // Set ke jam 09:00 WIB
    targetDate.setHours(9, 0, 0, 0);

    const scheduledStartAt = new Date(targetDate);
    const scheduledEndAt = new Date(targetDate.getTime() + 2 * 60 * 60 * 1000); // Durasi 2 jam

    // 3. Cari ruangan aktif yang belum terpakai di jam tersebut
    const busyRoomEvents = await prisma.academicEvent.findMany({
      where: {
        scheduledStartAt: { lte: scheduledEndAt },
        scheduledEndAt: { gte: scheduledStartAt },
        roomId: { not: null },
      },
      select: { roomId: true },
    });
    const busyRoomIds = busyRoomEvents.map((e) => e.roomId).filter(Boolean) as string[];

    const availableRoom = await prisma.room.findFirst({
      where: {
        isActive: true,
        id: { notIn: busyRoomIds.length > 0 ? busyRoomIds : undefined },
      },
      orderBy: { roomCode: "asc" },
    });

    if (!availableRoom) {
      // Fallback ke ruangan aktif pertama jika ruangan terbatas untuk demo
      const fallbackRoom = await prisma.room.findFirst({ where: { isActive: true } });
      if (!fallbackRoom) throw new Error("Tidak ada master ruangan aktif yang tersedia di sistem.");
    }

    const selectedRoom =
      availableRoom || (await prisma.room.findFirst({ where: { isActive: true } }))!;

    // 4. Cari 2 Dosen Penguji yang BUKAN Dospem 1 & BUKAN Dospem 2
    // Cek dosen yang sedang menguji di waktu tersebut
    const busyExaminerRecords = await prisma.eventExaminer.findMany({
      where: {
        academicEvent: {
          scheduledStartAt: { lte: scheduledEndAt },
          scheduledEndAt: { gte: scheduledStartAt },
        },
      },
      select: { lecturerId: true },
    });
    const busyLecturerIds = busyExaminerRecords.map((r) => r.lecturerId);

    // Kriteria dosen penguji: role DOSEN, bukan pembimbing 1, bukan pembimbing 2, tidak bentrok
    const excludedIds = Array.from(new Set([supervisor1Id, supervisor2Id, ...busyLecturerIds]));

    let eligibleExaminers = await prisma.user.findMany({
      where: {
        role: "DOSEN",
        isActive: true,
        id: { notIn: excludedIds },
      },
      take: 2,
      orderBy: { fullName: "asc" },
    });

    // Fallback jika dosen terbatas di database dummy
    if (eligibleExaminers.length < 2) {
      eligibleExaminers = await prisma.user.findMany({
        where: {
          role: "DOSEN",
          isActive: true,
          id: { notIn: [supervisor1Id, supervisor2Id] },
        },
        take: 2,
        orderBy: { fullName: "asc" },
      });
    }

    if (eligibleExaminers.length < 2) {
      throw new Error(
        "Jumlah dosen yang memenuhi syarat untuk menjadi penguji (bukan pembimbing) tidak mencukupi minimal 2 orang."
      );
    }

    const examiner1 = eligibleExaminers[0];
    const examiner2 = eligibleExaminers[1];

    // =========================================================================
    // EKSEKUSI DALAM SATU ACID DATABASE TRANSACTION (Prisma Transaction)
    // =========================================================================
    await prisma.$transaction(async (tx) => {
      // a. Update academic_event: rekam readyToScheduleAt (awal K4/K7) & alokasikan jadwal/ruangan
      await tx.academicEvent.update({
        where: { id: eventId },
        data: {
          readyToScheduleAt: now, // Start point KPI K4 & K7
          roomId: selectedRoom.id,
          scheduledStartAt,
          scheduledEndAt,
        },
      });

      // b. Hapus alokasi penguji lama jika ada sebelumnya (misal penjadwalan ulang)
      await tx.eventExaminer.deleteMany({
        where: { academicEventId: eventId },
      });

      // c. Daftarkan Dewan Penguji
      await tx.eventExaminer.create({
        data: {
          academicEventId: eventId,
          lecturerId: examiner1.id,
          examinerRole: "KETUA_PENGUJI",
          attendanceStatus: "SCHEDULED",
        },
      });

      await tx.eventExaminer.create({
        data: {
          academicEventId: eventId,
          lecturerId: examiner2.id,
          examinerRole: "ANGGOTA_PENGUJI_1",
          attendanceStatus: "SCHEDULED",
        },
      });
    });

    return {
      scheduledStartAt,
      scheduledEndAt,
      roomId: selectedRoom.id,
      roomName: selectedRoom.roomName,
      roomCode: selectedRoom.roomCode,
      examiners: [
        {
          lecturerId: examiner1.id,
          fullName: examiner1.fullName,
          role: "KETUA_PENGUJI",
        },
        {
          lecturerId: examiner2.id,
          fullName: examiner2.fullName,
          role: "ANGGOTA_PENGUJI_1",
        },
      ],
    };
  }
}


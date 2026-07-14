import { Meeting, MeetingStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';

export interface CreateMeetingData {
  title: string;
  originalAudio: string;
  mimeType?: string;
  fileSize?: number;
  userId: string;
  status?: MeetingStatus;
}

export interface FindManyOptions {
  userId: string;
  search?: string;
  skip: number;
  take: number;
}

/**
 * Repository layer - the only place that talks to Prisma for Meeting records.
 */
export const meetingRepository = {
  create(data: CreateMeetingData): Promise<Meeting> {
    return prisma.meeting.create({ data });
  },

  findById(id: string, userId: string): Promise<Meeting | null> {
    return prisma.meeting.findFirst({ where: { id, userId } });
  },

  async findMany({ userId, search, skip, take }: FindManyOptions): Promise<{ items: Meeting[]; total: number }> {
    const where: Prisma.MeetingWhereInput = {
      userId,
      ...(search ? { title: { contains: search, mode: 'insensitive' } } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.meeting.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      prisma.meeting.count({ where }),
    ]);

    return { items, total };
  },

  update(id: string, data: Prisma.MeetingUpdateInput): Promise<Meeting> {
    return prisma.meeting.update({ where: { id }, data });
  },

  delete(id: string): Promise<Meeting> {
    return prisma.meeting.delete({ where: { id } });
  },

  countByUser(userId: string): Promise<number> {
    return prisma.meeting.count({ where: { userId } });
  },

  countByStatus(userId: string, status: MeetingStatus): Promise<number> {
    return prisma.meeting.count({ where: { userId, status } });
  },
};

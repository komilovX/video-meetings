import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { PrismaService } from '../../../prisma/prisma.service';
import { UserRecord } from '../../users.types';
import { FindUserByEmailQuery } from '../find-user-by-email.query';

@QueryHandler(FindUserByEmailQuery)
export class FindUserByEmailHandler implements IQueryHandler<
  FindUserByEmailQuery,
  UserRecord | null
> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: FindUserByEmailQuery): Promise<UserRecord | null> {
    const user = await this.prisma.user.findUnique({
      where: { email: query.email },
    });

    if (!user) {
      return null;
    }

    return { id: user.id, email: user.email, passwordHash: user.passwordHash };
  }
}

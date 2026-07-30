import { UnauthorizedException } from '@nestjs/common';
import { IQueryHandler, QueryBus, QueryHandler } from '@nestjs/cqrs';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { FindUserByEmailQuery } from '../../../users/queries/find-user-by-email.query';
import { UserRecord } from '../../../users/users.types';
import { AuthResult } from '../../auth.types';
import { LoginQuery } from '../login.query';

@QueryHandler(LoginQuery)
export class LoginHandler implements IQueryHandler<LoginQuery, AuthResult> {
  constructor(
    private readonly queryBus: QueryBus,
    private readonly jwtService: JwtService,
  ) {}

  async execute(query: LoginQuery): Promise<AuthResult> {
    const { email, password } = query;

    const user = await this.queryBus.execute<
      FindUserByEmailQuery,
      UserRecord | null
    >(new FindUserByEmailQuery(email));

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return {
      accessToken: this.jwtService.sign({ sub: user.id, email: user.email }),
    };
  }
}

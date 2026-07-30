import { CommandBus, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { CreateUserCommand } from '../../../users/commands/create-user.command';
import { UserRecord } from '../../../users/users.types';
import { AuthResult } from '../../auth.types';
import { RegisterCommand } from '../register.command';

const SALT_ROUNDS = 10;

@CommandHandler(RegisterCommand)
export class RegisterHandler implements ICommandHandler<
  RegisterCommand,
  AuthResult
> {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly jwtService: JwtService,
  ) {}

  async execute(command: RegisterCommand): Promise<AuthResult> {
    const { email, password } = command;

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await this.commandBus.execute<CreateUserCommand, UserRecord>(
      new CreateUserCommand(email, passwordHash),
    );

    return {
      accessToken: this.jwtService.sign({ sub: user.id, email: user.email }),
    };
  }
}

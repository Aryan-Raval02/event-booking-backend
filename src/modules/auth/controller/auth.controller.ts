import { Request, Response } from 'express';
import { UnauthorizedException } from '../../../exception/unauthorized.exception';
import { sendSuccess } from '../../../utility/response.util';
import { parseWithSchema } from '../../../utility/validation.util';
import { loginSchema, registerSchema } from '../dto/auth.dto';
import { AuthService } from '../service/auth.service';

/**
 * HTTP controller handling authentication endpoints.
 */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const dto = parseWithSchema(registerSchema, req.body);
    const result = await this.authService.register(dto);
    sendSuccess(res, 201, result, 'User registered successfully');
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const dto = parseWithSchema(loginSchema, req.body);
    const result = await this.authService.login(dto);
    sendSuccess(res, 200, result, 'Login successful');
  };

  me = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedException();
    }
    const user = await this.authService.getCurrentUser(req.user.sub);
    sendSuccess(res, 200, { user });
  };
}

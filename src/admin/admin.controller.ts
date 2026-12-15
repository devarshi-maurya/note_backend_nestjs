import { Controller ,Get,UseGuards } from '@nestjs/common';
import { AdminService } from './admin.service.js';
import { RolesGuard } from '../common/guards/roles.guards.js';
import { AuthGuard } from '../auth/auth.guard.js';
import { Roles } from '../common/decorators/roles.decorators.js';

@Controller('api/admin')
@UseGuards(AuthGuard ,RolesGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('users')
  getAllUsers() {
    return this.adminService.getUsers();
  }


}

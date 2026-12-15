import { Controller, Get, UseGuards } from '@nestjs/common';
import { AdminService } from './admin.service.js';
import { RolesGuard } from '../common/guards/roles.guards.js';
import { AuthGuard } from '../auth/auth.guard.js';
import { Roles } from '../common/decorators/roles.decorators.js';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@Controller('api/admin')
@ApiTags('admin')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(private readonly adminService: AdminService) { }

  @Get('users')
  getAllUsers() {
    return this.adminService.getUsers();
  }
}

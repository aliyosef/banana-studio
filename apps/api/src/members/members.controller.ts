import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { MembersService } from './members.service';
import { InviteMemberDto, UpdateRoleDto } from './dto/member.dto';
import { Roles } from '@/auth/roles.decorator';
import { CurrentUser } from '@/auth/current-user.decorator';
import type { JwtPayload } from '@/auth/auth.types';

@Controller('members')
export class MembersController {
  constructor(private readonly members: MembersService) {}

  @Get()
  list(@CurrentUser() user: JwtPayload) {
    return this.members.list(user.sub);
  }

  @Roles('admin')
  @Post()
  invite(@Body() dto: InviteMemberDto) {
    return this.members.invite(dto);
  }

  @Roles('admin')
  @Patch(':id/role')
  setRole(@Param('id') id: string, @Body() dto: UpdateRoleDto) {
    return this.members.setRole(id, dto.role);
  }

  @Roles('admin')
  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string): Promise<void> {
    return this.members.remove(id);
  }
}

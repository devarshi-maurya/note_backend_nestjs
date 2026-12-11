import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}
  //defined for method and api route
  @Get()
  getHello(): string {
    //calling service method to get the response and return it to the client
    return this.appService.getHello();
  }
}

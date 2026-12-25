import { NextResponse } from "next/server";
import { AppError } from "@/models/errors";

export abstract class BaseController {
  protected ok<T>(data: T): NextResponse {
    return NextResponse.json(data, { status: 200 });
  }

  protected created<T>(data: T): NextResponse {
    return NextResponse.json(data, { status: 201 });
  }

  protected handleError(error: unknown, fallbackMessage: string): NextResponse {
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    console.error(`[${this.constructor.name}]`, error);
    return NextResponse.json({ error: fallbackMessage }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { secret } = await request.json();

    // Get the demo secret from environment variables
    const demoSecret = process.env.DEMO_SECRET;

    if (!demoSecret) {
      console.error("DEMO_SECRET environment variable is not set");
      return NextResponse.json(
        { error: "Demo secret not configured" },
        { status: 500 }
      );
    }

    // Verify the provided secret matches the environment variable
    if (secret === demoSecret) {
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json(
        { error: "Invalid secret" },
        { status: 401 }
      );
    }
  } catch (error) {
    console.error("Error verifying demo secret:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

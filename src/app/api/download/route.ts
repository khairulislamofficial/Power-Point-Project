import { NextRequest, NextResponse } from "next/server";
import { buildPptx, PresentationData } from "@/lib/buildPptx";

export async function POST(req: NextRequest) {
  try {
    const { presentationData, topic } = await req.json();

    if (!presentationData || !presentationData.slides || !presentationData.theme) {
      return NextResponse.json(
        { error: "Invalid presentation data" },
        { status: 400 }
      );
    }

    // Build the PPTX presentation in-memory
    const pptxBuffer = await buildPptx(presentationData as PresentationData);

    // Sanitize filename based on topic
    const safeTopic = (topic || "presentation")
      .trim()
      .replace(/[^a-zA-Z0-9\s-_]/g, "")
      .substring(0, 30);
    const filename = `${safeTopic || "presentation"}.pptx`;

    // Return the binary file as an attachment download
    return new NextResponse(pptxBuffer as any, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(filename)}"`,
      },
    });
  } catch (error: any) {
    console.error("Failed to build PPTX:", error);
    return NextResponse.json(
      { error: error.message || "Failed to build the PowerPoint file" },
      { status: 500 }
    );
  }
}

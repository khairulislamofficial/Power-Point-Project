import pptxgen from "pptxgenjs";

export interface SlideTheme {
  primaryColor: string;
  secondaryColor: string;
  textColor: string;
  backgroundColor: string;
}

export interface SlideData {
  title: string;
  layout: "title" | "bullets" | "two_column" | "stat_callout" | "quote";
  bullets?: string[];
  leftColumnTitle?: string;
  leftColumnContent?: string[];
  rightColumnTitle?: string;
  rightColumnContent?: string[];
  statNumber?: string;
  statLabel?: string;
  quoteText?: string;
  quoteAuthor?: string;
  notes: string;
}

export interface PresentationData {
  theme: SlideTheme;
  slides: SlideData[];
}

const cleanColor = (hex: string, fallback: string): string => {
  if (!hex) return fallback;
  let clean = hex.trim();
  if (clean.startsWith("#")) {
    clean = clean.substring(1);
  }
  return clean;
};

export async function buildPptx(data: PresentationData): Promise<Buffer> {
  const pptx = new pptxgen();

  // Set presentation layout to 16:9 widescreen
  pptx.layout = "LAYOUT_16x9";

  const themeBg = cleanColor(data.theme.backgroundColor, "FFFFFF");
  const themePrimary = cleanColor(data.theme.primaryColor, "1E2761");
  const themeSecondary = cleanColor(data.theme.secondaryColor, "CADCFC");
  const themeText = cleanColor(data.theme.textColor, "333333");

  data.slides.forEach((slideData, index) => {
    const slide = pptx.addSlide();

    // Set slide background color
    // Title slides get a dark/primary background for impact, content slides get the theme background
    if (slideData.layout === "title" || index === 0) {
      slide.background = { fill: themePrimary };
    } else {
      slide.background = { fill: themeBg };
    }

    // Set speaker notes if available
    if (slideData.notes) {
      slide.addNotes(slideData.notes);
    }

    switch (slideData.layout) {
      case "title": {
        // Main title slide styling
        slide.addText(slideData.title, {
          x: 0.5,
          y: 1.8,
          w: 9.0,
          h: 1.6,
          fontSize: 40,
          color: "FFFFFF", // Contrasting white on primary background
          align: "center",
          bold: true,
          fontFace: "Arial",
        });

        // Use notes or bullet description as subtitle if present
        const subtitle = slideData.statLabel || slideData.notes.split(".")[0] || "Presentation";
        slide.addText(subtitle, {
          x: 0.5,
          y: 3.6,
          w: 9.0,
          h: 0.8,
          fontSize: 20,
          color: themeSecondary,
          align: "center",
          fontFace: "Arial",
        });
        break;
      }

      case "bullets": {
        // Header
        slide.addText(slideData.title, {
          x: 0.6,
          y: 0.5,
          w: 8.8,
          h: 0.8,
          fontSize: 28,
          color: themePrimary,
          bold: true,
          fontFace: "Arial",
        });

        // Bullets list
        const bullets = slideData.bullets || [];
        if (bullets.length > 0) {
          const bulletObjects = bullets.map((b) => ({
            text: b,
            options: { bullet: true, indentLevel: 0, lineSpacing: 24 },
          }));

          slide.addText(bulletObjects, {
            x: 0.6,
            y: 1.5,
            w: 8.8,
            h: 3.6,
            fontSize: 16,
            color: themeText,
            fontFace: "Arial",
          });
        }
        break;
      }

      case "two_column": {
        // Header
        slide.addText(slideData.title, {
          x: 0.6,
          y: 0.5,
          w: 8.8,
          h: 0.8,
          fontSize: 28,
          color: themePrimary,
          bold: true,
          fontFace: "Arial",
        });

        // Left Column
        const leftTitle = slideData.leftColumnTitle || "Details";
        slide.addText(leftTitle, {
          x: 0.6,
          y: 1.4,
          w: 4.1,
          h: 0.5,
          fontSize: 18,
          color: themePrimary,
          bold: true,
          fontFace: "Arial",
        });

        const leftBullets = slideData.leftColumnContent || [];
        if (leftBullets.length > 0) {
          const leftBulletObjects = leftBullets.map((b) => ({
            text: b,
            options: { bullet: true, lineSpacing: 20 },
          }));
          slide.addText(leftBulletObjects, {
            x: 0.6,
            y: 2.0,
            w: 4.1,
            h: 3.1,
            fontSize: 14,
            color: themeText,
            fontFace: "Arial",
          });
        }

        // Right Column
        const rightTitle = slideData.rightColumnTitle || "Analysis";
        slide.addText(rightTitle, {
          x: 5.3,
          y: 1.4,
          w: 4.1,
          h: 0.5,
          fontSize: 18,
          color: themePrimary,
          bold: true,
          fontFace: "Arial",
        });

        const rightBullets = slideData.rightColumnContent || [];
        if (rightBullets.length > 0) {
          const rightBulletObjects = rightBullets.map((b) => ({
            text: b,
            options: { bullet: true, lineSpacing: 20 },
          }));
          slide.addText(rightBulletObjects, {
            x: 5.3,
            y: 2.0,
            w: 4.1,
            h: 3.1,
            fontSize: 14,
            color: themeText,
            fontFace: "Arial",
          });
        }
        break;
      }

      case "stat_callout": {
        // Header
        slide.addText(slideData.title, {
          x: 0.6,
          y: 0.5,
          w: 8.8,
          h: 0.8,
          fontSize: 28,
          color: themePrimary,
          bold: true,
          fontFace: "Arial",
        });

        // Stat Number
        const number = slideData.statNumber || "100%";
        slide.addText(number, {
          x: 0.6,
          y: 1.6,
          w: 8.8,
          h: 1.8,
          fontSize: 72,
          color: themeSecondary,
          bold: true,
          align: "center",
          fontFace: "Arial",
        });

        // Stat Label
        const label = slideData.statLabel || "Statistic Details";
        slide.addText(label, {
          x: 0.6,
          y: 3.6,
          w: 8.8,
          h: 1.2,
          fontSize: 20,
          color: themeText,
          align: "center",
          fontFace: "Arial",
        });
        break;
      }

      case "quote": {
        // Slide Title (Optional background border style layout)
        slide.addText(slideData.title, {
          x: 0.6,
          y: 0.5,
          w: 8.8,
          h: 0.6,
          fontSize: 20,
          color: themeSecondary,
          bold: true,
          align: "center",
          fontFace: "Arial",
        });

        // Quote Content
        const quote = slideData.quoteText || "No quote provided.";
        slide.addText(`"${quote}"`, {
          x: 1.0,
          y: 1.4,
          w: 8.0,
          h: 2.4,
          fontSize: 24,
          color: themePrimary,
          align: "center",
          italic: true,
          fontFace: "Arial",
        });

        // Quote Author
        const author = slideData.quoteAuthor || "Unknown";
        slide.addText(`- ${author}`, {
          x: 1.0,
          y: 3.9,
          w: 8.0,
          h: 0.6,
          fontSize: 16,
          color: themeText,
          align: "center",
          bold: true,
          fontFace: "Arial",
        });
        break;
      }

      default:
        // Default to plain slide
        slide.addText(slideData.title, {
          x: 0.6,
          y: 0.5,
          w: 8.8,
          h: 0.8,
          fontSize: 28,
          color: themePrimary,
          bold: true,
          fontFace: "Arial",
        });
        break;
    }
  });

  const buffer = await pptx.write({ outputType: "nodebuffer" });
  return buffer as Buffer;
}

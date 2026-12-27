import { ImageResponse } from "next/og";
import type { ReactElement } from "react";
import { BRAND_COLOR, SITE_NAME } from "./config";

/** Standard Open Graph image dimensions. */
export const OG_SIZE = { width: 1200, height: 630 } as const;

export interface OgTemplateOptions {
  /** Large headline text. */
  title: string;
  /** Optional secondary line beneath the title. */
  subtitle?: string;
  /** Optional footer text (e.g. a URL). */
  footer?: string;
}

/**
 * Branded OG image template. Returns the JSX tree consumed by `ImageResponse`.
 * Shared between the generic `/api/og` route and per-entity routes so every
 * social card looks consistent.
 */
export function ogTemplate({
  title,
  subtitle,
  footer,
}: OgTemplateOptions): ReactElement {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#fafafa",
        fontFamily: "sans-serif",
      }}
    >
      {/* Brand mark */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          position: "absolute",
          top: "48px",
          left: "64px",
        }}
      >
        <div
          style={{
            width: "28px",
            height: "28px",
            backgroundColor: BRAND_COLOR,
            borderRadius: "6px",
            display: "flex",
          }}
        />
        <span style={{ fontSize: "22px", fontWeight: 600, color: "#000" }}>
          {SITE_NAME}
        </span>
      </div>

      <div
        style={{
          fontSize: "64px",
          fontWeight: 700,
          color: "#0a0a0a",
          textAlign: "center",
          maxWidth: "960px",
          lineHeight: 1.15,
          display: "flex",
          padding: "0 64px",
        }}
      >
        {title}
      </div>

      {subtitle ? (
        <div
          style={{
            fontSize: "28px",
            fontWeight: 400,
            color: "#737373",
            marginTop: "20px",
            textAlign: "center",
            maxWidth: "840px",
            display: "flex",
            padding: "0 64px",
          }}
        >
          {subtitle}
        </div>
      ) : null}

      {footer ? (
        <div
          style={{
            position: "absolute",
            bottom: "48px",
            fontSize: "18px",
            color: "#a3a3a3",
            display: "flex",
          }}
        >
          {footer}
        </div>
      ) : null}
    </div>
  );
}

export interface ResumeOgOptions {
  name: string;
  tagline?: string;
  /** Display URL, e.g. "rezume.so/jane". */
  url: string;
}

/**
 * Social card for a shared resume link. Shows only the owner's name, their
 * tagline and the link, next to an abstract page illustration: never any
 * resume content.
 */
export function resumeOgTemplate({ name, tagline, url }: ResumeOgOptions): ReactElement {
  const titleSize = name.length > 28 ? 60 : 76;
  const line = (width: string, height = 10, color = "#e5e5e5") => (
    <div style={{ display: "flex", width, height: `${height}px`, borderRadius: "5px", backgroundColor: color }} />
  );

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        backgroundColor: "#fafafa",
        fontFamily: "sans-serif",
        padding: "64px 72px",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between", paddingRight: "48px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{ width: "28px", height: "28px", backgroundColor: BRAND_COLOR, borderRadius: "6px", display: "flex" }} />
          <span style={{ fontSize: "26px", fontWeight: 600, color: "#000" }}>{SITE_NAME}</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: "24px", fontWeight: 600, letterSpacing: "3px", color: BRAND_COLOR }}>
            RESUME
          </div>
          <div
            style={{
              display: "flex",
              fontSize: `${titleSize}px`,
              fontWeight: 700,
              color: "#0a0a0a",
              lineHeight: 1.1,
              marginTop: "16px",
            }}
          >
            {name}
          </div>
          {tagline ? (
            <div style={{ display: "flex", fontSize: "30px", color: "#525252", marginTop: "20px", lineHeight: 1.3 }}>
              {tagline}
            </div>
          ) : null}
        </div>

        <div
          style={{
            display: "flex",
            alignSelf: "flex-start",
            fontSize: "24px",
            color: "#404040",
            backgroundColor: "#fff",
            border: "1px solid #e5e5e5",
            borderRadius: "999px",
            padding: "10px 22px",
          }}
        >
          {url}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: "340px",
          height: "440px",
          alignSelf: "center",
          backgroundColor: "#fff",
          border: "1px solid #e5e5e5",
          borderRadius: "14px",
          boxShadow: "0 24px 48px rgba(0,0,0,0.08)",
          padding: "36px 32px",
          gap: "14px",
        }}
      >
        {line("60%", 18, "#d4d4d4")}
        {line("40%", 10, BRAND_COLOR)}
        <div style={{ display: "flex", height: "12px" }} />
        {line("100%")}
        {line("92%")}
        {line("96%")}
        {line("70%")}
        <div style={{ display: "flex", height: "12px" }} />
        {line("35%", 12, "#d4d4d4")}
        {line("100%")}
        {line("88%")}
        {line("94%")}
        {line("60%")}
      </div>
    </div>
  );
}

/**
 * Link-preview images must not outlive a resume going private, so cache them
 * briefly instead of next/og's default one-year immutable header.
 */
const OG_CACHE_HEADERS = { "Cache-Control": "public, max-age=600" };

/** Build a complete `ImageResponse` from the branded template. */
export function ogImageResponse(options: OgTemplateOptions): ImageResponse {
  return new ImageResponse(ogTemplate(options), OG_SIZE);
}

/** Build the shared-resume card, or the generic Rezume card when there is no public resume. */
export function resumeOgImageResponse(options: ResumeOgOptions | null): ImageResponse {
  const element = options
    ? resumeOgTemplate(options)
    : ogTemplate({ title: SITE_NAME, subtitle: "Your resume, one link", footer: "rezume.so" });
  return new ImageResponse(element, { ...OG_SIZE, headers: OG_CACHE_HEADERS });
}

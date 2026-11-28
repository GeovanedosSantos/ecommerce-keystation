import { describe, expect, it } from "vitest";
import { extractYoutubeId } from "./youtube";

describe("extractYoutubeId", () => {
  it.each([
    ["dQw4w9WgXcQ"],
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s"],
    ["https://youtu.be/dQw4w9WgXcQ?si=abc"],
    ["https://www.youtube.com/embed/dQw4w9WgXcQ"],
    ["https://youtube.com/shorts/dQw4w9WgXcQ"],
  ])("extrai o ID de %j", (input) => {
    expect(extractYoutubeId(input)).toBe("dQw4w9WgXcQ");
  });

  it.each([
    ["dQw4w9WgXc"],
    ["https://vimeo.com/watch?v=dQw4w9WgXcQ"],
    ["https://www.youtube.com/channel/dQw4w9WgXcQ"],
  ])("recusa %j", (input) => {
    expect(extractYoutubeId(input)).toBeNull();
  });
});

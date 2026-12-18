import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AiRobot } from "./AiRobot";

describe("AiRobot", () => {
  it("renders on the server as a named image", () => {
    expect(renderToString(<AiRobot label="Assistant" />)).toContain('aria-label="Assistant"');
  });
  it("supports decorative, paused, and invalid-size states", () => {
    const { container, rerender } = render(<AiRobot size={NaN} paused />);
    const robot = container.querySelector("svg")!;
    expect(robot.getAttribute("aria-hidden")).toBe("true");
    expect(robot.getAttribute("data-paused")).toBe("true");
    expect(robot.style.width).toBe("64px");
    rerender(<AiRobot label="Assistant" size={120} />);
    expect(screen.getByRole("img", { name: "Assistant" }).getAttribute("data-paused")).toBeNull();
  });
  it("uses shared sizes and tone classes and animates each mouth bar", () => {
    const { container, rerender } = render(<AiRobot size="xl" tone="blue" />);
    const robot = container.querySelector("svg")!;
    expect(robot.style.width).toBe("128px");
    expect(robot.getAttribute("class")).toContain("text-blue-500");
    expect(robot.querySelectorAll(".cj-ai-robot-bar")).toHaveLength(6);
    rerender(<AiRobot size={120} tone="rose" />);
    expect(robot.style.width).toBe("120px");
    expect(robot.getAttribute("class")).toContain("text-rose-500");
  });

  it("applies an active tone override only while active", () => {
    const { rerender } = render(<AiRobot tone="teal" activeTone="rose" hoverable label="Assistant" />);
    const robot = screen.getByRole("img", { name: "Assistant" });
    expect(robot.classList.contains("text-teal-500")).toBe(true);
    expect(robot.classList.contains("hover:text-teal-600")).toBe(true);
    expect(robot.classList.contains("dark:hover:text-teal-300")).toBe(true);

    rerender(<AiRobot tone="teal" activeTone="rose" hoverable active label="Assistant" />);
    expect(robot.style.getPropertyValue("--cj-ai-robot-active-light")).toBe("color-mix(in oklab, var(--color-rose-500) 60%, var(--color-rose-600))");
    expect(robot.style.getPropertyValue("--cj-ai-robot-active-dark")).toBe("color-mix(in oklab, var(--color-rose-400) 60%, var(--color-rose-300))");
    expect([...robot.classList].some((name) => name.includes("hover:"))).toBe(false);

    rerender(<AiRobot tone="teal" active label="Assistant" />);
    expect(robot.style.getPropertyValue("--cj-ai-robot-active-light")).toContain("--color-teal-500");
    expect(robot.style.getPropertyValue("--cj-ai-robot-active-dark")).toContain("--color-teal-400");
  });

  it("renders independently masked solid robots with animated cutouts and the selected tone", () => {
    const { container } = render(<><AiRobot variant="solid" tone="blue" /><AiRobot variant="solid" tone="rose" paused /></>);
    const robots = container.querySelectorAll("svg");
    const masks = container.querySelectorAll("mask");
    expect(masks).toHaveLength(2);
    expect(masks[0].id).not.toBe(masks[1].id);
    robots.forEach((robot, index) => {
      expect(robot.querySelector(`path[mask="url(#${masks[index].id})"]`)).toBeTruthy();
      expect(robot.querySelector("mask .cj-ai-robot-eyes")).toBeTruthy();
      expect(robot.querySelectorAll(".cj-ai-robot-bar")).toHaveLength(6);
    });
    expect(robots[0].getAttribute("class")).toContain("text-blue-500");
    expect(robots[1].getAttribute("class")).toContain("text-rose-500");
    expect(robots[1].getAttribute("data-paused")).toBe("true");
  });

  it("renders Bip in outline and solid styles with independent masks and shared controls", () => {
    const { container, rerender } = render(<AiRobot identity="bip" tone="rose" size="sm" label="Bip" />);
    const robot = screen.getByRole("img", { name: "Bip" });
    expect(robot.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(robot.getAttribute("class")).toContain("text-rose-500");
    expect(robot.style.width).toBe("48px");
    expect(robot.querySelector(".cj-ai-robot-antenna")).toBeTruthy();
    expect(robot.querySelector(".cj-ai-robot-eyes")).toBeTruthy();
    expect(robot.querySelector("mask")).toBeNull();
    rerender(<><AiRobot identity="bip" variant="solid" paused /><AiRobot identity="bip" variant="solid" /></>);
    const masks = container.querySelectorAll("mask");
    expect(masks).toHaveLength(2);
    expect(masks[0].id).not.toBe(masks[1].id);
    expect(masks[0].querySelector(".cj-ai-robot-eyes")).toBeTruthy();
    expect(container.querySelector("svg")?.getAttribute("data-paused")).toBe("true");
  });

  it("keeps Bop as the default identity", () => {
    const { container } = render(<AiRobot />);
    expect(container.querySelector("svg")?.getAttribute("viewBox")).toBe("0 0 64 64");
    expect(container.querySelector(".cj-ai-robot-wave")).toBeTruthy();
  });

  it("renders Bit with animated features in both styles and independent solid masks", () => {
    const { container, rerender } = render(<AiRobot identity="bit" tone="teal" size="lg" label="Bit" />);
    const robot = screen.getByRole("img", { name: "Bit" });
    expect(robot.getAttribute("viewBox")).toBe("0 0 15 15");
    expect(robot.getAttribute("class")).toContain("text-teal-500");
    expect(robot.style.width).toBe("96px");
    expect(robot.querySelector(".cj-ai-robot-antenna")).toBeTruthy();
    expect(robot.querySelector(".cj-ai-robot-eyes")).toBeTruthy();
    expect(robot.querySelector(".cj-ai-robot-bit-mouth")).toBeTruthy();
    rerender(<><AiRobot identity="bit" variant="solid" paused /><AiRobot identity="bit" variant="solid" /></>);
    const masks = container.querySelectorAll("mask");
    expect(masks).toHaveLength(2);
    expect(masks[0].id).not.toBe(masks[1].id);
    expect(masks[0].querySelector(".cj-ai-robot-eyes")).toBeTruthy();
    expect(masks[0].querySelector(".cj-ai-robot-bit-mouth")).toBeTruthy();
    expect(container.querySelector("svg")?.getAttribute("data-paused")).toBe("true");
  });

  it("renders Hex in both styles with shared controls and independent solid masks", () => {
    const { container, rerender } = render(<AiRobot identity="hex" tone="blue" size="sm" label="Hex" />);
    const robot = screen.getByRole("img", { name: "Hex" });
    expect(robot.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(robot.getAttribute("class")).toContain("text-blue-500");
    expect(robot.style.width).toBe("48px");
    expect(robot.querySelector(".cj-ai-robot-antenna")).toBeTruthy();
    expect(robot.querySelector(".cj-ai-robot-eyes")).toBeTruthy();
    expect(robot.querySelector(".cj-ai-robot-bit-mouth")).toBeTruthy();
    expect(robot.querySelector("mask")).toBeNull();
    rerender(<><AiRobot identity="hex" variant="solid" paused /><AiRobot identity="hex" variant="solid" /></>);
    const masks = container.querySelectorAll("mask");
    expect(masks).toHaveLength(2);
    expect(masks[0].id).not.toBe(masks[1].id);
    expect(masks[0].querySelector(".cj-ai-robot-eyes")).toBeTruthy();
    expect(masks[0].querySelector(".cj-ai-robot-bit-mouth")).toBeTruthy();
    expect(container.querySelector("svg")?.getAttribute("data-paused")).toBe("true");
  });

  it("renders Io in both styles with animated eyes and independent solid masks", () => {
    const { container, rerender } = render(<AiRobot identity="io" tone="teal" size="lg" label="Io" />);
    const robot = screen.getByRole("img", { name: "Io" });
    expect(robot.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(robot.getAttribute("class")).toContain("text-teal-500");
    expect(robot.style.width).toBe("96px");
    expect(robot.querySelector(".cj-ai-robot-antenna")).toBeTruthy();
    expect(robot.querySelector(".cj-ai-robot-eyes")).toBeTruthy();
    expect(robot.querySelector("mask")).toBeNull();
    rerender(<><AiRobot identity="io" variant="solid" paused /><AiRobot identity="io" variant="solid" /></>);
    const masks = container.querySelectorAll("mask");
    expect(masks).toHaveLength(2);
    expect(masks[0].id).not.toBe(masks[1].id);
    expect(masks[0].querySelector(".cj-ai-robot-eyes")).toBeTruthy();
    expect(container.querySelectorAll(".cj-ai-robot-io-mouth")).toHaveLength(2);
    expect(container.querySelector("svg")?.getAttribute("data-paused")).toBe("true");
  });

  it("renders Andy with an animated wave and visor in both styles", () => {
    const { container, rerender } = render(<AiRobot identity="andy" tone="blue" size="lg" label="Andy" />);
    const robot = screen.getByRole("img", { name: "Andy" });
    expect(robot.getAttribute("viewBox")).toBe("0 -77.5 1179 1179");
    expect(robot.getAttribute("class")).toContain("text-blue-500");
    expect(robot.style.width).toBe("96px");
    expect(robot.querySelector(".cj-ai-robot-wave")).toBeTruthy();
    expect(robot.querySelector(".cj-ai-robot-eyes")).toBeTruthy();
    expect(robot.querySelector("mask")).toBeNull();
    rerender(<><AiRobot identity="andy" variant="solid" paused /><AiRobot identity="andy" variant="solid" /></>);
    const masks = container.querySelectorAll("mask");
    expect(masks).toHaveLength(2);
    expect(masks[0].id).not.toBe(masks[1].id);
    expect(masks[0].querySelector(".cj-ai-robot-eyes")).toBeTruthy();
    expect(container.querySelector("svg")?.getAttribute("data-paused")).toBe("true");
  });

  it("renders Spark with animated eyes and arms in both styles", () => {
    const { container, rerender } = render(<AiRobot identity="spark" tone="blue" size="lg" label="Spark" />);
    const robot = screen.getByRole("img", { name: "Spark" });
    expect(robot.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(robot.getAttribute("class")).toContain("text-blue-500");
    expect(robot.style.width).toBe("96px");
    expect(robot.querySelector(".cj-ai-robot-spark-left")).toBeTruthy();
    expect(robot.querySelector(".cj-ai-robot-spark-right")).toBeTruthy();
    expect(robot.querySelector(".cj-ai-robot-spark-head .cj-ai-robot-eyes")).toBeTruthy();
    expect(robot.querySelector(".cj-ai-robot-eyes")).toBeTruthy();
    expect(robot.querySelector("mask")).toBeNull();
    rerender(<><AiRobot identity="spark" variant="solid" paused /><AiRobot identity="spark" variant="solid" /></>);
    const masks = container.querySelectorAll("mask");
    expect(masks).toHaveLength(2);
    expect(masks[0].id).not.toBe(masks[1].id);
    expect(masks[0].querySelector(".cj-ai-robot-eyes")).toBeTruthy();
    expect(container.querySelectorAll(".cj-ai-robot-spark-head polygon[mask]")).toHaveLength(2);
    expect(container.querySelector("svg")?.getAttribute("data-paused")).toBe("true");
  });

  it.each(["pixel", "orbit", "nova", "echo", "dash", "mochi", "gizmo"] as const)(
    "renders %s in both variants with accessible labels and independent masks",
    (identity) => {
      const { container, rerender } = render(<AiRobot identity={identity} tone="teal" size="lg" label={identity} />);
      const robot = screen.getByRole("img", { name: identity });
      expect(robot.getAttribute("viewBox")).toBe("0 0 32 32");
      expect(robot.getAttribute("class")).toContain("text-teal-500");
      expect(robot.style.width).toBe("96px");
      expect(robot.querySelector(".cj-ai-robot-eyes")).toBeTruthy();
      expect(robot.querySelector("mask")).toBeNull();
      rerender(<><AiRobot identity={identity} variant="solid" paused /><AiRobot identity={identity} variant="solid" /></>);
      const masks = container.querySelectorAll("mask");
      expect(masks).toHaveLength(2);
      expect(masks[0].id).not.toBe(masks[1].id);
      expect(masks[0].querySelector(".cj-ai-robot-eyes")).toBeTruthy();
      expect(container.querySelector("svg")?.getAttribute("data-paused")).toBe("true");
    },
  );

  it.each(["outline", "solid"] as const)("joins Echo's animated wave to its ears in %s style", (variant) => {
    const { container, rerender } = render(<AiRobot identity="echo" variant={variant} />);
    expect(container.querySelector(".cj-ai-robot-echo-wave")?.getAttribute("d")).toContain("M8.5 4.2");
    const css = container.querySelector("style")?.textContent ?? "";
    expect(css).toContain('data-paused="true"] .cj-ai-robot-echo-wave');
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*\.cj-ai-robot-echo-wave/);
    rerender(<AiRobot identity="echo" variant={variant} paused />);
    expect(container.querySelector("svg")?.getAttribute("data-paused")).toBe("true");
  });

  it.each(["outline", "solid"] as const)("renders Dash's wave and exterior fins in %s style", (variant) => {
    const { container, rerender } = render(<AiRobot identity="dash" variant={variant} />);
    expect(container.querySelector(".cj-ai-robot-wave")).toBeTruthy();
    expect(container.querySelector('path[d="M5 10.5 1.5 7 3 14l1.5.7M27 10.5 30.5 7 29 14l-1.5.7"]')).toBeTruthy();
    rerender(<AiRobot identity="dash" variant={variant} paused />);
    expect(container.querySelector("svg")?.getAttribute("data-paused")).toBe("true");
  });

  it.each(["outline", "solid"] as const)("renders Mochi's animated ears in %s style", (variant) => {
    const { container, rerender } = render(<AiRobot identity="mochi" variant={variant} />);
    expect(container.querySelector(".cj-ai-robot-mochi-ear-left")).toBeTruthy();
    expect(container.querySelector(".cj-ai-robot-mochi-ear-right")).toBeTruthy();
    const css = container.querySelector("style")?.textContent ?? "";
    expect(css).toContain('data-paused="true"] .cj-ai-robot-mochi-ear-left');
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*\.cj-ai-robot-mochi-ear-right/);
    rerender(<AiRobot identity="mochi" variant={variant} paused />);
    expect(container.querySelector("svg")?.getAttribute("data-paused")).toBe("true");
  });

  it.each(["outline", "solid"] as const)("renders Gizmo's visor, jaw and antenna in %s style", (variant) => {
    const { container } = render(<AiRobot identity="gizmo" variant={variant} />);
    expect(container.querySelector(".cj-ai-robot-antenna circle")).toBeTruthy();
    expect(container.querySelector(".cj-ai-robot-gear")).toBeNull();
    expect(container.querySelector(".cj-ai-robot-eyes")).toBeTruthy();
    expect(container.querySelectorAll(".cj-ai-robot-bar")).toHaveLength(3);
  });

  it.each(["outline", "solid"] as const)("renders Maestro's animated network in %s style", (variant) => {
    const { container, rerender } = render(<AiRobot identity="maestro" variant={variant} tone="blue" label="Orchestrator" />);
    const robot = screen.getByRole("img", { name: "Orchestrator" });
    expect(robot.getAttribute("viewBox")).toBe("0 0 32 32");
    expect(robot.getAttribute("class")).toContain("text-blue-500");
    expect(robot.querySelectorAll(".cj-ai-robot-maestro-node")).toHaveLength(3);
    expect(robot.querySelectorAll(".cj-ai-robot-maestro-signal")).toHaveLength(3);
    const branches = robot.querySelectorAll(".cj-ai-robot-maestro-branches");
    expect(branches).toHaveLength(2);
    branches.forEach((branch) => {
      expect(branch.querySelectorAll(".cj-ai-robot-maestro-node")).toHaveLength(1);
      expect(branch.querySelectorAll(".cj-ai-robot-maestro-signal")).toHaveLength(1);
    });
    expect(robot.querySelectorAll(".cj-ai-robot-bar")).toHaveLength(3);
    expect(Boolean(robot.querySelector("mask"))).toBe(variant === "solid");
    const css = container.querySelector("style")?.textContent ?? "";
    expect(css).toContain('data-paused="true"] .cj-ai-robot-maestro-node');
    expect(css).toContain('data-paused="true"] .cj-ai-robot-maestro-branches { animation: none; }');
    expect(css).toContain('data-paused="true"] .cj-ai-robot-maestro-signal { display: none; }');
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*\.cj-ai-robot-maestro-node/);
    rerender(<AiRobot identity="maestro" variant={variant} paused />);
    expect(container.querySelector("svg")?.getAttribute("data-paused")).toBe("true");
  });

  it("keeps Maestro's solid masks independent", () => {
    const { container } = render(<><AiRobot identity="maestro" variant="solid" /><AiRobot identity="maestro" variant="solid" /></>);
    const masks = container.querySelectorAll("mask");
    expect(masks).toHaveLength(2);
    expect(masks[0].id).not.toBe(masks[1].id);
  });

  it.each(["outline", "solid"] as const)("renders Switch's three routes in %s style", (variant) => {
    render(<AiRobot identity="switch" variant={variant} tone="violet" label="Switch" paused />);
    const robot = screen.getByRole("img", { name: "Switch" });
    expect(robot.getAttribute("viewBox")).toBe("0 0 32 32");
    expect(robot.classList.contains("text-violet-500")).toBe(true);
    expect(robot.querySelectorAll(".cj-ai-robot-switch-signal")).toHaveLength(3);
    expect(robot.querySelector(".cj-ai-robot-eyes")).toBeTruthy();
    expect(Boolean(robot.querySelector("mask"))).toBe(variant === "solid");
    expect(robot.getAttribute("data-paused")).toBe("true");
  });

  it.each(["outline", "solid"] as const)("renders Relay's central light and staggered side ports in %s style", (variant) => {
    render(<AiRobot identity="relay" variant={variant} label="Relay" />);
    const robot = screen.getByRole("img", { name: "Relay" });
    expect(robot.getAttribute("viewBox")).toBe("0 0 32 32");
    const lights = [...robot.querySelectorAll<SVGElement>(".cj-ai-robot-relay-light")];
    expect(lights.map((light) => light.tagName)).toEqual(["circle", "rect", "rect"]);
    expect(lights.map((light) => light.style.animationDelay)).toEqual(["", "-2.4s", "-1.2s"]);
    expect(Boolean(robot.querySelector("mask"))).toBe(variant === "solid");
  });

  it.each(["outline", "solid"] as const)("renders the Routing icon and a separate moving signal in %s style", (variant) => {
    render(<AiRobot identity="routing" variant={variant} label="Routing" tone="teal" paused />);
    const robot = screen.getByRole("img", { name: "Routing" });
    expect(robot.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(robot.classList.contains("text-teal-500")).toBe(true);
    expect(robot.querySelectorAll(".cj-ai-robot-routing-pin")).toHaveLength(2);
    expect(robot.querySelector(".cj-ai-robot-routing-track")).toBeTruthy();
    expect(robot.querySelector(".cj-ai-robot-routing-signal")?.getAttribute("opacity")).toBe("0");
  });

  it.each(["scout", "merit"] as const)("renders %s in both styles with its animated role symbol", (identity) => {
    const { container, rerender } = render(<AiRobot identity={identity} label={identity} tone="blue" />);
    const robot = screen.getByRole("img", { name: identity });
    expect(robot.getAttribute("viewBox")).toBe("0 0 32 32");
    expect(robot.getAttribute("class")).toContain("text-blue-500");
    expect(robot.querySelector(identity === "scout" ? ".cj-ai-robot-scout-lens" : ".cj-ai-robot-merit-check")).toBeTruthy();
    expect(robot.querySelector(".cj-ai-robot-eyes")).toBeTruthy();
    rerender(<><AiRobot identity={identity} variant="solid" paused /><AiRobot identity={identity} variant="solid" /></>);
    const masks = container.querySelectorAll("mask");
    expect(masks).toHaveLength(2);
    expect(masks[0].id).not.toBe(masks[1].id);
    const solidRobot = container.querySelector("svg");
    expect(solidRobot?.querySelector(".cj-ai-robot-eyes")).toBeTruthy();
    expect(solidRobot?.querySelector(`[mask="url(#${masks[0].id})"]`)).toBeTruthy();
    expect(container.querySelector("svg")?.getAttribute("data-paused")).toBe("true");
  });

  it.each(["outline", "solid"] as const)("renders Scout's antenna, mouth and magnifying glass in %s style", (variant) => {
    const { container } = render(<AiRobot identity="scout" variant={variant} />);
    expect(container.querySelector(".cj-ai-robot-antenna")).toBeTruthy();
    expect(container.querySelectorAll(".cj-ai-robot-bar")).toHaveLength(3);
    expect(container.querySelector(".cj-ai-robot-scout-lens circle")).toBeTruthy();
  });

});

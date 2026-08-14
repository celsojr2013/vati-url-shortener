import { render, screen } from "@testing-library/react";
import { vi } from "vitest";
import LoginPage from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

describe("LoginPage", () => {
  it("oferece autenticação por e-mail e senha", async () => {
    render(await LoginPage({}));

    expect(screen.getByRole("heading", { name: /acesse sua conta/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/e-mail/i)).toHaveAttribute("name", "email");
    expect(screen.getByLabelText(/senha/i)).toHaveAttribute("name", "password");
    expect(screen.getByRole("button", { name: /entrar/i })).toBeInTheDocument();
  });
});

import { render, screen } from "@testing-library/react";
import Home from "./page";

describe("Home", () => {
  it("apresenta a proposta do encurtador e a ação de entrada", () => {
    render(<Home />);

    expect(screen.getByRole("heading", { name: /links curtos,?\s*resultados grandes/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /acessar plataforma/i })).toHaveAttribute("href", "/login");
    expect(screen.getByText("lk.vati.rocks/meulink")).toBeInTheDocument();
  });
});

import { describe, expect, it } from "vitest";
import {
  buildShortUrl,
  generateSafeSlug,
  generateSlug,
  validateCustomSlug,
  validateDestinationUrl,
} from "./short-links";

describe("domínio de links curtos", () => {
  it("gera cinco caracteres Base62 usando aleatoriedade injetada", () => {
    expect(generateSlug(() => 0)).toBe("aaaaa");
    expect(generateSlug(() => 0.999999)).toBe("99999");
  });

  it("não retorna rotas reservadas na geração automática", () => {
    const values = [11, 14, 6, 8, 13, 0, 0, 0, 0, 0];
    let index = 0;
    const random = () => (values[index++] + 0.1) / 62;

    expect(generateSafeSlug(random)).toBe("aaaaa");
  });

  it.each(["meulink", "Campanha-2026", "a_Q"])('aceita slug customizado "%s"', (slug) => {
    expect(validateCustomSlug(slug)).toBe(slug);
  });

  it.each(["ab", "admin", "api", "signup", "forgot-password", "reset-password", "com espaço", "inválido!"])(
    'rejeita slug customizado "%s"',
    (slug) => expect(() => validateCustomSlug(slug)).toThrow(),
  );

  it("aceita somente destinos HTTP/HTTPS externos ao domínio curto", () => {
    expect(validateDestinationUrl(" https://vati.rocks/campanha ", "https://lk.vati.rocks")).toBe(
      "https://vati.rocks/campanha",
    );
    expect(() => validateDestinationUrl("javascript:alert(1)", "https://lk.vati.rocks")).toThrow();
    expect(() => validateDestinationUrl("https://lk.vati.rocks/loop", "https://lk.vati.rocks")).toThrow();
  });

  it("monta a URL curta sem barras duplicadas", () => {
    expect(buildShortUrl("https://lk.vati.rocks/", "aQ23A")).toBe("https://lk.vati.rocks/aQ23A");
  });
});

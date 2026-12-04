import { afterEach, describe, expect, it, vi } from "vitest"

import { downloadBlob } from "./download"

describe("downloadBlob", () => {
  afterEach(() => {
    Reflect.deleteProperty(URL, "createObjectURL")
    Reflect.deleteProperty(URL, "revokeObjectURL")
    vi.restoreAllMocks()
  })

  it("cria, clica e revoga o link de download", () => {
    const createObjectURL = vi.fn(() => "blob:mock")
    const revokeObjectURL = vi.fn()
    const clickedAnchors: HTMLAnchorElement[] = []

    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      writable: true,
      value: createObjectURL,
    })
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      writable: true,
      value: revokeObjectURL,
    })
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(
      function (this: HTMLAnchorElement) {
        clickedAnchors.push(this)
      },
    )

    const blob = new Blob(["conteúdo"], { type: "application/pdf" })

    downloadBlob(blob, "prova.pdf")

    expect(createObjectURL).toHaveBeenCalledWith(blob)
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock")
    expect(clickedAnchors).toHaveLength(1)
    expect(clickedAnchors[0]?.download).toBe("prova.pdf")
    expect(clickedAnchors[0]?.href).toBe("blob:mock")
  })
})

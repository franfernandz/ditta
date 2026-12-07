import { describe, expect, it } from "vitest";
import {
  buildShippingAddress,
  describeDeliveryTime,
  isMiCorreoConfigured,
  isValidPostalCode,
  normalizePostalCode,
  packageForUnits,
  provinceCodeFor,
  provinceNameForCode,
  validatePackageDimensions,
  validateShippingAddress,
} from "@/lib/shipping";
import { miCorreoConfigFromStore } from "@/lib/micorreo";
import { makeStore } from "./helpers";

describe("provincias y códigos postales", () => {
  it("mapea provincias a los códigos de MiCorreo", () => {
    expect(provinceCodeFor("CABA")).toBe("C");
    expect(provinceCodeFor("Ciudad Autónoma de Buenos Aires")).toBe("C");
    expect(provinceCodeFor("Córdoba")).toBe("X");
    expect(provinceCodeFor("Entre Ríos")).toBe("E");
    expect(provinceCodeFor("Tierra del Fuego")).toBe("V");
    expect(provinceCodeFor("Provincia inexistente")).toBeNull();
  });

  it("devuelve el nombre canónico de cada código", () => {
    expect(provinceNameForCode("C")).toBe("CABA");
    expect(provinceNameForCode("X")).toBe("Córdoba");
  });

  it("acepta CP de 4 dígitos y CPA", () => {
    expect(isValidPostalCode("1425")).toBe(true);
    expect(isValidPostalCode("C1425ABC")).toBe(true);
    expect(isValidPostalCode("c 1425 abc")).toBe(true);
    expect(isValidPostalCode("123")).toBe(false);
    expect(isValidPostalCode("ABC")).toBe(false);
    expect(normalizePostalCode(" c1425abc ")).toBe("C1425ABC");
  });
});

describe("paquete de MiCorreo", () => {
  it("multiplica el peso por la cantidad de unidades", () => {
    const base = {
      weightGrams: 800,
      heightCm: 10,
      widthCm: 20,
      lengthCm: 30,
    };
    expect(packageForUnits(base, 3)).toEqual({ ...base, weightGrams: 2400 });
    expect(packageForUnits(base, 0).weightGrams).toBe(800);
  });

  it("valida peso y medidas", () => {
    expect(
      validatePackageDimensions({
        weightGrams: 1000,
        heightCm: 10,
        widthCm: 20,
        lengthCm: 30,
      }),
    ).toBeNull();
    expect(
      validatePackageDimensions({
        weightGrams: 0,
        heightCm: 10,
        widthCm: 20,
        lengthCm: 30,
      }),
    ).toContain("mayores a 0");
    expect(
      validatePackageDimensions({
        weightGrams: 60000,
        heightCm: 10,
        widthCm: 20,
        lengthCm: 30,
      }),
    ).toContain("peso máximo");
    expect(
      validatePackageDimensions({
        weightGrams: 1000,
        heightCm: 200,
        widthCm: 200,
        lengthCm: 200,
      }),
    ).toContain("suma de los lados");
  });
});

describe("dirección de envío", () => {
  it("exige calle, número, ciudad y CP para entrega a domicilio", () => {
    expect(
      validateShippingAddress(
        {
          postalCode: "1425",
          province: "CABA",
          streetName: "Av. Corrientes",
          streetNumber: "1234",
          city: "CABA",
        },
        "D",
      ),
    ).toBeNull();

    expect(
      validateShippingAddress(
        { postalCode: "1425", province: "CABA", city: "CABA" },
        "D",
      ),
    ).toContain("calle y el número");
  });

  it("exige una sucursal para retiro", () => {
    expect(
      validateShippingAddress(
        { postalCode: "1425", province: "CABA" },
        "S",
      ),
    ).toContain("sucursal");

    expect(
      validateShippingAddress(
        {
          postalCode: "1425",
          province: "CABA",
          agencyCode: "C0001",
        },
        "S",
      ),
    ).toBeNull();
  });

  it("arma la dirección con el código de provincia", () => {
    expect(
      buildShippingAddress({
        postalCode: " c1425abc ",
        province: "CABA",
        streetName: " Av. Corrientes ",
        streetNumber: " 1234 ",
        city: " CABA ",
      }),
    ).toEqual({
      streetName: "Av. Corrientes",
      streetNumber: "1234",
      floor: null,
      apartment: null,
      city: "CABA",
      province: "CABA",
      provinceCode: "C",
      postalCode: "C1425ABC",
    });
  });
});

describe("configuración de MiCorreo", () => {
  it("solo está configurada con todos los datos de acceso", () => {
    const configured = makeStore({
      miCorreoEnabled: true,
      miCorreoCustomerId: "customer-1",
      miCorreoUser: "user",
      miCorreoPassword: "secret",
      miCorreoOriginPostalCode: "1425",
    });

    expect(isMiCorreoConfigured(configured)).toBe(true);
    expect(miCorreoConfigFromStore(configured)).toMatchObject({
      customerId: "customer-1",
      originPostalCode: "1425",
    });

    expect(
      isMiCorreoConfigured({ ...configured, miCorreoEnabled: false }),
    ).toBe(false);
    expect(
      isMiCorreoConfigured({ ...configured, miCorreoPassword: null }),
    ).toBe(false);
    expect(
      isMiCorreoConfigured({
        ...configured,
        miCorreoOriginPostalCode: "123",
      }),
    ).toBe(false);
  });
});

describe("describeDeliveryTime", () => {
  it("describe el plazo de entrega", () => {
    expect(
      describeDeliveryTime({
        deliveredType: "D",
        productType: "CP",
        productName: "Clásico",
        costCents: 1000,
        deliveryTimeMin: "2",
        deliveryTimeMax: "5",
      }),
    ).toBe("2 a 5 días hábiles");
  });
});

/**
 * Plantillas de email para el flujo de registro y incorporación.
 *
 * Se usan tanto para el alta de tienda como para el usuario store.
 * Los textos están pensados para tono comercial pero cercano de Ditta.
 */

/** 30 minutos de validez para enlaces en desarrollo. */
export const REGISTRATION_EMAIL_TTL_MINUTES = 30;

/**
 * Email de confirmación de tienda enviado al correo de acceso.
 *
 * Se dispara justo después de crear la tienda y la cuenta de usuario.
 * Contiene el nombre de la tienda, el slug (URL pública) y un enlace
 * directo al panel de la tienda.
 */
export function buildStoreConfirmationEmail(
  email: string,
  storeName: string,
  slug: string,
): { to: string; subject: string; text: string; html: string } {
  const loginUrl = `/tienda-admin`;

  const text = `
Hola!

Gracias por registrarte en Ditta. Tu tienda ha sido creada exitosamente.

Datos de tu tienda:
- Nombre: ${storeName}
- URL pública: https://tudominio.com/${slug}

Ya puedes ingresar al panel de administración:
${loginUrl}

Si tenés alguna duda, escribí a soporte o consultá la documentación.

Saludos,
El equipo de Ditta
`.trim();

  const html = `
<div style="font-family: Arial, sans-serif; line-height: 1.5; color: #171717;">
  <h1 style="font-size: 20px;">¡Tu tienda en Ditta ya está lista!</h1>
  <p>Hola!</p>
  <p>Gracias por registrarte en <strong>Ditta</strong>. Tu tienda ha sido creada exitosamente.</p>
  
  <h2>Datos de tu tienda:</h2>
  <ul>
    <li><strong>Nombre:</strong> ${storeName}</li>
    <li><strong>URL pública:</strong> <a href="https://tudominio.com/${slug}" style="color: #171717;;">https://tudominio.com/${slug}</a></li>
  </ul>
  
  <p>Ya puedes ingresar al panel de administración:</p>
  <p>
    <a href="${loginUrl}" style="background: #171717; color: #ffffff; padding: 12px 20px; border-radius: 10px; text-decoration: none; font-weight: bold;">
      Ir al panel de control
    </a>
  </p>
  
  <p>Si tenés alguna duda, escribí a soporte o consultá la documentación.</p>
  
  <p>Saludos,<br/>
  <strong>El equipo de Ditta</strong></p>
</div>
`.trim();

  return { to: email, subject: "Tu tienda en Ditta está lista", text, html };
}

/**
 * Email de bienvenida enviado al dueño de la tienda.
 *
 * Se dispara después de crear la cuenta de usuario. Da la bienvenida
 * y resume los próximos pasos para poner la tienda en marcha.
 */
export function buildWelcomeEmail(
  email: string,
  ownerName: string,
): { to: string; subject: string; text: string; html: string } {
  const dashboardUrl = `/tienda-admin`;

  const text = `
Hola ${ownerName!}

Bienvenido/a a Ditta 🎉

Acabas de crear tu cuenta y tu tienda está activa. Aquí tienes los próximos pasos para comenzar:

1. Ingresa al panel de administración: ${dashboardUrl}
2. Sube tu foto de perfil (opcional) desde Ajustes > Perfil
3. Agrega tus primeros productos o servicios desde el asistente
4. Configura tus métodos de pago (Mercado Pago o transferencia)
5. Define tu disponibilidad de turnos y horarios

¿No sabés por dónde empezar? El asistente te guiará paso a paso.

¡Éxitos con tu puesto en la feria más grande del mundo!

Saludos,
El equipo de Ditta
`.trim();

  const html = `
<div style="font-family: Arial, sans-serif; line-height: 1.5; color: #171717;">
  <h1 style="font-size: 20px;">¡Bienvenido/a a Ditta! 🎉</h1>
  <p>Hola <strong>${ownerName}</strong>!</p>
  <p>Acabas de crear tu cuenta y tu tienda está activa. Aquí tienes los <strong>próximos pasos</strong> para comenzar:</p>
  
  <ol>
    <li>Ingresa al panel de administración: <a href="${dashboardUrl}" style="color: #171717;">${dashboardUrl}</a></li>
    <li>Sube tu foto de perfil (opcional) desde <strong>Ajustes > Perfil</strong></li>
    <li>Agrega tus primeros productos o servicios desde el asistente</li>
    <li>Configura tus métodos de pago (Mercado Pago o transferencia)</li>
    <li>Define tu disponibilidad de turnos y horarios</li>
  </ol>
  
  <p><strong>¿No sabés por dónde empezar?</strong> El asistente te guiará paso a paso.</p>
  
  <p>¡Éxitos con tu puesto en la feria más grande del mundo!</p>
  
  <p>Saludos,<br/>
  <strong>El equipo de Ditta</strong></p>
</div>
`.trim();

  return { to: email, subject: "Bienvenido/a a Ditta", text, html };
}
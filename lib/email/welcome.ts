export interface WelcomeEmailInput {
  displayName?: string | null
  email: string
  appUrl: string
}

export interface ComposedEmail {
  subject: string
  previewText: string
  html: string
  text: string
}

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function firstName(displayName?: string | null) {
  const first = (displayName ?? '').trim().split(/\s+/)[0] ?? ''
  return first.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 40)
}

/**
 * Builds the branded passenger welcome email. Table-based layout and inline
 * styles keep it readable in Gmail, Outlook and Apple Mail.
 */
export function buildWelcomeEmail({ displayName, email, appUrl }: WelcomeEmailInput): ComposedEmail {
  const baseUrl = appUrl.replace(/\/+$/, '')
  const dashboardUrl = `${baseUrl}/passenger`
  const name = firstName(displayName)
  const greetingName = name || 'traveller'
  const safeName = escapeHtml(greetingName)
  const safeEmail = escapeHtml(email)
  const safeUrl = escapeHtml(dashboardUrl)
  const subject = name ? `Welcome to BusMind, ${name}` : 'Welcome to BusMind'
  const previewText = 'Your BusMind passenger account is ready — see what is next on your corridor and report issues in seconds.'

  const highlights = [
    {
      title: 'Know before you go',
      body: 'See upcoming buses with live-style arrival estimates and how full each bus is before you leave.',
    },
    {
      title: 'Find the right route',
      body: 'Search by bus number, route or destination across the REVA University, Yelahanka, Jakkur and Peenya corridors.',
    },
    {
      title: 'Be heard by operators',
      body: 'Report overcrowding, delays or skipped stops and follow the operations desk response in My Reports.',
    },
  ]

  const highlightRows = highlights
    .map(
      (item, index) => `
              <tr>
                <td style="padding:${index === 0 ? '0' : '14px'} 0 0 0;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                    <tr>
                      <td width="26" valign="top" style="padding-top:2px;">
                        <div style="width:10px;height:10px;border-radius:3px;background:#24a879;"></div>
                      </td>
                      <td valign="top">
                        <p style="margin:0;font-size:14px;line-height:20px;font-weight:700;color:#1c3a31;">${escapeHtml(item.title)}</p>
                        <p style="margin:4px 0 0 0;font-size:13px;line-height:20px;color:#5a7168;">${escapeHtml(item.body)}</p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>`,
    )
    .join('')

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#eef4ef;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;mso-hide:all;">${escapeHtml(previewText)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#eef4ef;padding:28px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">
            <tr>
              <td style="padding:0 6px 18px 6px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td width="40" valign="middle">
                      <div style="width:38px;height:38px;border-radius:11px;background:#0d6b50;color:#ffffff;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:17px;font-weight:700;line-height:38px;text-align:center;">B</div>
                    </td>
                    <td valign="middle" style="padding-left:11px;">
                      <p style="margin:0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;font-weight:700;letter-spacing:-0.2px;color:#253b35;">BusMind</p>
                      <p style="margin:3px 0 0 0;font-family:'Courier New',Courier,monospace;font-size:9px;letter-spacing:1.6px;text-transform:uppercase;color:#5a7168;">Passenger portal</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="background-color:#ffffff;border:1px solid #dcefe5;border-radius:24px;padding:34px 32px 30px 32px;">
                <p style="margin:0;font-family:'Courier New',Courier,monospace;font-size:11px;letter-spacing:1.8px;text-transform:uppercase;color:#0d6b50;">Welcome aboard</p>
                <h1 style="margin:12px 0 0 0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:26px;line-height:33px;font-weight:700;letter-spacing:-0.4px;color:#253b35;">Welcome to BusMind, ${safeName}.</h1>
                <p style="margin:14px 0 0 0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:24px;color:#445f56;">
                  Your passenger account is ready. BusMind keeps you one step ahead on your Bengaluru corridor — see what is arriving next, and tell operators when something is not right.
                </p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px;background-color:#f3f9f5;border:1px solid #e1efe8;border-radius:16px;">
                  <tr>
                    <td style="padding:20px 20px 20px 20px;">
                      <p style="margin:0 0 14px 0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#5a7168;">What you can do now</p>
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                        ${highlightRows}
                      </table>
                    </td>
                  </tr>
                </table>
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:26px;">
                  <tr>
                    <td align="center" bgcolor="#0d6b50" style="border-radius:12px;">
                      <a href="${safeUrl}" target="_blank" style="display:inline-block;padding:14px 28px;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;font-weight:700;line-height:20px;color:#ffffff;text-decoration:none;border-radius:12px;">Open your passenger dashboard</a>
                    </td>
                  </tr>
                </table>
                <p style="margin:14px 0 0 0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:18px;color:#7a8f87;">
                  Or paste this link into your browser:<br />
                  <a href="${safeUrl}" target="_blank" style="color:#0d6b50;text-decoration:underline;word-break:break-all;">${safeUrl}</a>
                </p>
                <p style="margin:22px 0 0 0;padding-top:18px;border-top:1px solid #e6f0ea;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:19px;color:#5a7168;">
                  Signed in with <strong style="color:#253b35;">${safeEmail}</strong>. If you ever spot a problem on your route, open <strong style="color:#253b35;">Report an Issue</strong> and the operations desk will see it right away.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 8px 0 8px;">
                <p style="margin:0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;line-height:17px;color:#7a8f87;text-align:center;">
                  You received this email because a BusMind passenger account was created for this address.<br />
                  BusMind is a demonstration build with simulated transit data and no live BMTC feed. This is an automated message.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`

  const text = [
    `Welcome to BusMind, ${greetingName}.`,
    '',
    'Your passenger account is ready. BusMind keeps you one step ahead on your Bengaluru corridor — see what is arriving next, and tell operators when something is not right.',
    '',
    'What you can do now:',
    ...highlights.map((item) => `- ${item.title}: ${item.body}`),
    '',
    `Open your passenger dashboard: ${dashboardUrl}`,
    '',
    `Signed in with ${email}. If you spot a problem on your route, open Report an Issue and the operations desk will see it right away.`,
    '',
    'You received this email because a BusMind passenger account was created for this address.',
    'BusMind is a demonstration build with simulated transit data and no live BMTC feed. This is an automated message.',
  ].join('\n')

  return { subject, previewText, html, text }
}

import { Resend } from 'resend'

let resend: Resend | null = null

export function getResend() {
  const config = useRuntimeConfig()
  const apiKey = config.resendApiKey || process.env.RESEND_API_KEY
  if (!apiKey) {
    throw createError({ statusCode: 500, statusMessage: 'Missing Resend API key' })
  }

  resend ??= new Resend(apiKey)
  return resend
}

export async function sendRestaurantStatusEmail(input: {
  to: string
  restaurantName: string
  status: 'approved' | 'rejected' | 'suspended'
  reason?: string | null
}) {
  const config = useRuntimeConfig()
  const subjectMap = {
    approved: 'O teu restaurante foi aprovado no Pratiko',
    rejected: 'Atualizacao da candidatura ao Pratiko',
    suspended: 'Acesso Pratiko suspenso'
  }

  const copyMap = {
    approved: `Boas noticias: ${input.restaurantName} foi aprovado. Ja podes publicar menus e gerar QR codes.`,
    rejected: `A candidatura de ${input.restaurantName} foi rejeitada.${input.reason ? ` Motivo: ${input.reason}` : ''}`,
    suspended: `${input.restaurantName} foi suspenso temporariamente. Contacta o suporte para mais detalhes.`
  }

  await getResend().emails.send({
    from: config.resendFromEmail || 'Pratiko <hello@pratiko.app>',
    to: input.to,
    subject: subjectMap[input.status],
    html: `
      <div style="font-family:Inter,Arial,sans-serif;line-height:1.6;color:#18181b">
        <h1 style="font-size:24px">Pratiko</h1>
        <p>${copyMap[input.status]}</p>
        <p style="color:#71717a">Obrigado,<br/>Equipa Pratiko</p>
      </div>
    `
  })
}


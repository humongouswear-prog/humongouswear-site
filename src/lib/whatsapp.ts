export function waLink(
  message: string, 
  phone?: string
) {  
  const number = (phone ?? "").replace(/\D/g, "
  const query = `text=${encodeURIComponent(mess
  return number
    ? `https://wa.me/${number}?${query}`
    : `https://api.whatsapp.com/send?${query}`;
}

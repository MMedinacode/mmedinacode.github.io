// Botón "Copiar el correo": sirve en computadores sin programa de correo configurado.
document.getElementById('copiar').onclick = async () => {
  const aviso = document.getElementById('copiado')
  try {
    await navigator.clipboard.writeText('matias.medinam26@gmail.com')
    aviso.textContent = 'Correo copiado.'
  } catch {
    aviso.textContent = 'No se pudo copiar. Selecciona el correo de arriba.'
  }
}

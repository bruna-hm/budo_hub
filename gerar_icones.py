from pathlib import Path
from PIL import Image, ImageOps

PASTA = Path("frontend/img")
LOGO = PASTA / "logo.png"
FUNDO = (18, 25, 24, 255)

def montar(tamanho, proporcao, nome):
    logo = Image.open(LOGO).convert("RGBA")
    alfa = logo.getchannel("A")
    caixa = alfa.getbbox()
    if caixa:
        logo = logo.crop(caixa)
        alfa = alfa.crop(caixa)

    branco = Image.new("L", logo.size, 255)
    logo_branco = Image.merge("RGBA", (branco, branco, branco, alfa))

    lado = int(tamanho * proporcao)
    logo_branco = ImageOps.contain(logo_branco, (lado, lado), Image.LANCZOS)

    tela = Image.new("RGBA", (tamanho, tamanho), FUNDO)
    posicao = ((tamanho - logo_branco.width) // 2, (tamanho - logo_branco.height) // 2)
    tela.alpha_composite(logo_branco, posicao)
    tela.convert("RGB").save(PASTA / nome)
    print("Criado:", PASTA / nome)

montar(192, 0.70, "icon-192.png")
montar(512, 0.70, "icon-512.png")
montar(512, 0.55, "icon-maskable-512.png")
montar(180, 0.70, "apple-touch-icon.png")
from fastapi import APIRouter, Depends, HTTPException
from app.schemas import Nota, NotaCreate
from app.dados import notas as notas_dados
from app.dependencias import usuario_atual

router = APIRouter(prefix="/notas", tags=["notas"])

def tupla_nota(nota): return Nota(id=nota[0], texto=nota[1])

@router.get("/", response_model=list[Nota])
def listar_notas(usuario = Depends(usuario_atual)):
    return [tupla_nota(nota) for nota in notas_dados.listar_notas(usuario[0])]

@router.post("/", response_model=Nota, status_code=201)
def cadastrar_nota(nota: NotaCreate, usuario = Depends(usuario_atual)):
    texto = nota.texto.strip()
    if not texto:
        raise HTTPException(status_code=422, detail="A anotação não pode ficar vazia")
    try:
        nota_id = notas_dados.criar_nota(texto, usuario[0])
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e))
    return Nota(id=nota_id, texto=texto)

@router.delete("/{nota_id}", status_code=204)
def excluir_nota(nota_id: int, usuario = Depends(usuario_atual)):
    if not notas_dados.buscar_nota(nota_id, usuario[0]):
        raise HTTPException(status_code=404, detail="Anotação não encontrada")
    notas_dados.excluir_nota(nota_id, usuario[0])
    return None
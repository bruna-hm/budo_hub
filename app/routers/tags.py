from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from app.schemas import (
    Tag, TagResumo, TagCreate, TagUpdate, TagsDoObjeto,
    CategoriaTag, CategoriaTagCreate, CategoriaTagUpdate,
)
from app.dados import tags as tags_dados
from app.dados import alunos as alunos_dados
from app.dados import aulas as aulas_dados
from app.dados import pagamentos as pagamentos_dados
from app.dependencias import usuario_atual

router = APIRouter(prefix="/tags", tags=["tags"])

def tupla_tag(tag): return Tag(id=tag[0], nome=tag[1], descricao=tag[2], cor=tag[3], categoria_id=tag[4])

def tupla_categoria(categoria): return CategoriaTag(id=categoria[0], nome=categoria[1])

def tags_resumo(linhas):
    return [TagResumo(id=linha[0], nome=linha[1], cor=linha[2]) for linha in linhas]

def anexar_tags(itens, tipo, usuario_id):
    mapa = tags_dados.mapa_de_tags(tipo, usuario_id)
    for item in itens:
        item.tags = tags_resumo(mapa.get(item.id, []))
    return itens

def conferir_categoria(categoria_id, usuario_id):
    if categoria_id is not None and not tags_dados.buscar_categoria(categoria_id, usuario_id):
        raise HTTPException(status_code=404, detail="Categoria não encontrada")

@router.get("/categorias", response_model=list[CategoriaTag])
def listar_categorias(usuario = Depends(usuario_atual)):
    return [tupla_categoria(categoria) for categoria in tags_dados.listar_categorias(usuario[0])]

@router.post("/categorias", response_model=CategoriaTag, status_code=201)
def cadastrar_categoria(categoria: CategoriaTagCreate, usuario = Depends(usuario_atual)):
    nome = categoria.nome.strip()
    if not nome:
        raise HTTPException(status_code=422, detail="O nome da categoria não pode ficar vazio")
    try:
        categoria_id = tags_dados.criar_categoria(nome, usuario[0])
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e))
    return CategoriaTag(id=categoria_id, nome=nome)

@router.patch("/categorias/{categoria_id}", response_model=CategoriaTag)
def editar_categoria(categoria_id: int, dados: CategoriaTagUpdate, usuario = Depends(usuario_atual)):
    usuario_id = usuario[0]
    conferir_categoria(categoria_id, usuario_id)
    enviados = dados.model_dump(exclude_unset=True)
    if "nome" in enviados:
        nome = (enviados["nome"] or "").strip()
        if not nome:
            raise HTTPException(status_code=422, detail="O nome da categoria não pode ficar vazio")
        try:
            tags_dados.editar_nome_categoria(categoria_id, nome, usuario_id)
        except ValueError as e:
            raise HTTPException(status_code=409, detail=str(e))
    return tupla_categoria(tags_dados.buscar_categoria(categoria_id, usuario_id))

@router.delete("/categorias/{categoria_id}", status_code=204)
def excluir_categoria(categoria_id: int, usuario = Depends(usuario_atual)):
    conferir_categoria(categoria_id, usuario[0])
    tags_dados.excluir_categoria(categoria_id, usuario[0])
    return None

@router.get("/", response_model=list[Tag])
def listar_tags(usuario = Depends(usuario_atual)):
    return [tupla_tag(tag) for tag in tags_dados.listar_tags(usuario[0])]

@router.post("/", response_model=Tag, status_code=201)
def cadastrar_tag(tag: TagCreate, usuario = Depends(usuario_atual)):
    usuario_id = usuario[0]
    nome = tag.nome.strip()
    if not nome:
        raise HTTPException(status_code=422, detail="O nome da tag não pode ficar vazio")
    conferir_categoria(tag.categoria_id, usuario_id)
    descricao = (tag.descricao or "").strip() or None
    try:
        tag_id = tags_dados.criar_tag(nome, descricao, tag.cor, tag.categoria_id, usuario_id)
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e))
    return Tag(id=tag_id, nome=nome, descricao=descricao, cor=tag.cor, categoria_id=tag.categoria_id)

@router.patch("/{tag_id}", response_model=Tag)
def editar_tag(tag_id: int, dados: TagUpdate, usuario = Depends(usuario_atual)):
    usuario_id = usuario[0]
    if not tags_dados.buscar_tag(tag_id, usuario_id):
        raise HTTPException(status_code=404, detail="Tag não encontrada")
    enviados = dados.model_dump(exclude_unset=True)
    if "nome" in enviados:
        nome = (enviados["nome"] or "").strip()
        if not nome:
            raise HTTPException(status_code=422, detail="O nome da tag não pode ficar vazio")
        enviados["nome"] = nome
    if "cor" in enviados and enviados["cor"] is None:
        raise HTTPException(status_code=422, detail="O campo 'cor' não pode ser nulo")
    if "categoria_id" in enviados:
        conferir_categoria(enviados["categoria_id"], usuario_id)
    try:
        if "nome" in enviados:
            tags_dados.editar_nome_tag(tag_id, enviados["nome"], usuario_id)
        if "descricao" in enviados:
            descricao = (enviados["descricao"] or "").strip() or None
            tags_dados.editar_descricao_tag(tag_id, descricao, usuario_id)
        if "cor" in enviados:
            tags_dados.editar_cor_tag(tag_id, enviados["cor"], usuario_id)
        if "categoria_id" in enviados:
            tags_dados.editar_categoria_tag(tag_id, enviados["categoria_id"], usuario_id)
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e))
    return tupla_tag(tags_dados.buscar_tag(tag_id, usuario_id))

@router.delete("/{tag_id}", status_code=204)
def excluir_tag(tag_id: int, usuario = Depends(usuario_atual)):
    if not tags_dados.buscar_tag(tag_id, usuario[0]):
        raise HTTPException(status_code=404, detail="Tag não encontrada")
    tags_dados.excluir_tag(tag_id, usuario[0])
    return None

@router.put("/objetos/{tipo}/{objeto_id}", response_model=list[TagResumo])
def definir_tags(tipo: Literal["aluno", "aula", "pagamento"], objeto_id: int, corpo: TagsDoObjeto, usuario = Depends(usuario_atual)):
    usuario_id = usuario[0]
    buscar = {
        "aluno": alunos_dados.buscar_aluno,
        "aula": aulas_dados.buscar_aula,
        "pagamento": pagamentos_dados.buscar_pagamento,
    }[tipo]
    if buscar(objeto_id, usuario_id) is None:
        raise HTTPException(status_code=404, detail="Item não encontrado")
    try:
        tags_dados.definir_tags_do_objeto(tipo, objeto_id, usuario_id, corpo.tag_ids)
    except ValueError:
        raise HTTPException(status_code=404, detail="Tag não encontrada")
    mapa = tags_dados.mapa_de_tags(tipo, usuario_id)
    return tags_resumo(mapa.get(objeto_id, []))
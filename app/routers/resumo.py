from datetime import date

from fastapi import APIRouter, Depends, Query
from app.schemas import Resumo
from app.dados import resumo as resumo_dados
from app.dependencias import usuario_atual

router = APIRouter(prefix="/resumo", tags=["resumo"])

@router.get("/", response_model=Resumo)
def obter_resumo(ano: int | None = Query(default=None, ge=2000, le=2100), usuario = Depends(usuario_atual)):
    ano = ano or date.today().year
    total_alunos, alunos_ativos, quantidade_pendentes, valor_pendente, receita_por_mes = resumo_dados.buscar_resumo(ano, usuario[0])
    return Resumo(
        ano=ano,
        total_alunos=total_alunos,
        alunos_ativos=alunos_ativos,
        pagamentos_pendentes=quantidade_pendentes,
        valor_pendente=valor_pendente,
        receita_por_mes=receita_por_mes,
    )
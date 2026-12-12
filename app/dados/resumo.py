from app.db import connect_db

def buscar_resumo(ano, usuario_id):
    con = connect_db()
    try:
        cursor = con.cursor()

        cursor.execute(
            "SELECT COUNT(*), COALESCE(SUM(ativo), 0) FROM alunos WHERE usuario_id = ?",
            (usuario_id,),
        )
        total_alunos, alunos_ativos = cursor.fetchone()

        cursor.execute(
            "SELECT COUNT(*), COALESCE(SUM(valor), 0) FROM pagamentos WHERE usuario_id = ? AND status = 'pendente'",
            (usuario_id,),
        )
        quantidade_pendentes, valor_pendente = cursor.fetchone()

        cursor.execute(
            "SELECT substr(mes_referencia, 6, 2), SUM(valor) FROM pagamentos "
            "WHERE usuario_id = ? AND status = 'pago' AND substr(mes_referencia, 1, 4) = ? "
            "GROUP BY 1",
            (usuario_id, str(ano)),
        )
        receita_por_mes = [0] * 12
        for mes, total in cursor.fetchall():
            receita_por_mes[int(mes) - 1] = total

        return total_alunos, alunos_ativos, quantidade_pendentes, valor_pendente, receita_por_mes
    finally:
        con.close()
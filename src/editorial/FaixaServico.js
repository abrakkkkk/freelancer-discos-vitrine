'use client';

import { useEffect, useState } from 'react';
import { FaWhatsapp } from 'react-icons/fa';
import { FiClock, FiTruck } from 'react-icons/fi';
import { WHATSAPP_PHONE } from '@/utils/cartUtils';
import {
  HORARIO_CURTO,
  HORARIO_DIAS_FECHADOS,
  estaFechadaHoje,
} from '@/utils/horarioLoja';

// Faixa vermelha no topo de todas as páginas (vem do layout).
// Exibe horário em destaque (com selo "Fechada hoje" aos domingos e segundas), entregas e WhatsApp.
export default function FaixaServico() {
  const [fechadaHoje, setFechadaHoje] = useState(false);

  useEffect(() => {
    setFechadaHoje(estaFechadaHoje());
  }, []);

  return (
    <div className="vlFaixa">
      <p className="vlFaixaItem vlFaixaHorario tabularNums">
        <FiClock size={14} aria-hidden="true" className={fechadaHoje ? 'vlFaixaLongo' : undefined} />
        {fechadaHoje && <span className="vlFaixaFechada">Fechada hoje</span>}
        <span className="vlFaixaLongo">
          {HORARIO_CURTO} · {HORARIO_DIAS_FECHADOS}
        </span>
        <span className="vlFaixaCurto">Ter–sáb 9h–17h</span>
      </p>
      <span className="vlFaixaDivisor" aria-hidden="true" />
      <p className="vlFaixaItem">
        <FiTruck size={14} aria-hidden="true" />
        <span className="vlFaixaLongo">Entregas para todo o Brasil</span>
        <span className="vlFaixaCurto">Envio p/ todo o Brasil</span>
      </p>
      <span className="vlFaixaDivisor vlFaixaLongo" aria-hidden="true" />
      <a
        className="vlFaixaItem vlFaixaLongo"
        href={`https://wa.me/${WHATSAPP_PHONE}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <FaWhatsapp size={15} aria-hidden="true" />
        Também estamos disponíveis no WhatsApp
      </a>
    </div>
  );
}

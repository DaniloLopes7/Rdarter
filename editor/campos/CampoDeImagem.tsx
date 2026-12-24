import { useState } from 'react';
import { Icone } from '../comum/Icone';

interface Props { nome: string; valor: string; id?: string; aoMudar: (valor: string) => void }
/** O elemento guarda a imagem dentro dele. Uma foto grande deixaria a biblioteca e cada projeto pesados. */
const LIMITE = 2_000_000;

export function CampoDeImagem({ nome, valor, id, aoMudar }: Props) {
  const [problema, setProblema] = useState('');
  const ler = (arquivo: File | undefined) => {
    if (!arquivo) return;
    if (!/^image\/(png|jpeg|gif|webp|svg\+xml)$/.test(arquivo.type)) return setProblema(`“${arquivo.name}” não é uma imagem que o app abre.`);
    if (arquivo.size > LIMITE) return setProblema('Esta imagem tem mais de 2 MB. Reduza o tamanho dela antes.');
    const leitor = new FileReader();
    leitor.onload = () => { setProblema(''); aoMudar(String(leitor.result)); };
    leitor.onerror = () => setProblema('Não consegui ler esta imagem.');
    leitor.readAsDataURL(arquivo);
  };
  return (
    <div className="rd-campo">
      <span className="rd-campo__topo">{nome}</span>
      <label className="rd-escolher"><Icone nome="imagem" />{valor.startsWith('data:') ? 'Trocar imagem' : 'Escolher imagem'}<input id={id} type="file" aria-label={nome} accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml" onChange={e => { ler(e.target.files?.[0]); e.target.value = ''; }} /></label>
      {problema && <p role="alert" className="rd-campo__ajuda rd-campo__ajuda--erro">{problema}</p>}
    </div>
  );
}

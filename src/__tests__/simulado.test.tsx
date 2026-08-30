import React from 'react';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { OptionButton } from '../components/OptionButton';
import { Timer } from '../components/Timer';
import { SupportTextPanel } from '../components/SupportTextPanel';
import { Toggle } from '../components/Toggle';
import { AnotacaoField } from '../components/AnotacaoField';
import { OrigemConcurso } from '../components/OrigemConcurso';
import { FolhaRosto } from '../components/FolhaRosto';
import { storage } from '../services/storage';

describe('OptionButton — micro-interações táteis (Constituição III / IV)', () => {
  it('renderiza com profundidade mecânica 3D (borda inferior espessa)', () => {
    render(<OptionButton texto="Alternativa A" isSelected={false} onClick={() => {}} />);
    const btn = screen.getByRole('button', { name: /Alternativa A/ });
    expect(btn.className).toMatch(/border-b-\[6px\]/);
    expect(btn.className).toMatch(/active:translate-y-1/);
  });

  it('dispara onClick uma única vez por toque', () => {
    const onClick = jest.fn();
    render(<OptionButton texto="Alternativa B" isSelected={false} onClick={onClick} />);
    fireEvent.click(screen.getByRole('button', { name: /Alternativa B/ }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('ignora cliques enquanto travado (debounce / anti-duplo-clique)', () => {
    const onClick = jest.fn();
    render(<OptionButton texto="Alternativa C" isSelected={false} locked onClick={onClick} />);
    const btn = screen.getByRole('button', { name: /Alternativa C/ });
    fireEvent.click(btn);
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
    expect(btn).toHaveAttribute('aria-disabled', 'true');
  });

  it('renderiza o badge A–E padronizado a partir do índice', () => {
    render(<OptionButton texto="primeira" index={0} isSelected={false} onClick={() => {}} />);
    render(<OptionButton texto="terceira" index={2} isSelected={false} onClick={() => {}} />);
    expect(screen.getByRole('button', { name: /primeira/ })).toHaveTextContent('A');
    expect(screen.getByRole('button', { name: /terceira/ })).toHaveTextContent('C');
  });

  it('só revela cor de acerto/erro após seleção com feedback imediato', () => {
    const { rerender } = render(
      <OptionButton texto="Certa" isSelected={false} isCorrect showImmediateFeedback onClick={() => {}} />
    );
    let btn = screen.getByRole('button', { name: /Certa/ });
    expect(btn.className).not.toMatch(/emerald/);

    rerender(
      <OptionButton texto="Certa" isSelected isCorrect showImmediateFeedback onClick={() => {}} />
    );
    btn = screen.getByRole('button', { name: /Certa/ });
    expect(btn.className).toMatch(/emerald/);
  });

  it('revisão: marca a correta em verde mesmo sem seleção e a errada marcada em vermelho', () => {
    render(<OptionButton texto="gabarito" isSelected={false} isCorrect revealCorrect onClick={() => {}} />);
    render(<OptionButton texto="errei" isSelected isCorrect={false} revealCorrect onClick={() => {}} />);
    expect(screen.getByRole('button', { name: /gabarito/ }).className).toMatch(/emerald/);
    expect(screen.getByRole('button', { name: /errei/ }).className).toMatch(/rose/);
  });

  it('seleção provisória (tentative) usa contorno índigo, sem preencher', () => {
    render(<OptionButton texto="prov" tentative isSelected={false} onClick={() => {}} />);
    const btn = screen.getByRole('button', { name: /prov/ });
    expect(btn.className).toMatch(/indigo-50/);
    expect(btn.className).not.toMatch(/bg-indigo-600/);
  });
});

describe('OrigemConcurso', () => {
  it('recolhido por padrão; expande mostrando órgão · banca · ano', () => {
    render(<OrigemConcurso banca="CESGRANRIO" orgao="PETROBRAS" ano={2018} />);
    expect(screen.queryByText(/PETROBRAS · CESGRANRIO · 2018/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Origem da questão/ }));
    expect(screen.getByText('PETROBRAS · CESGRANRIO · 2018')).toBeInTheDocument();
  });
});

describe('FolhaRosto', () => {
  it('mostra o nome do bloco e dispara onContinue ao tocar', () => {
    const onContinue = jest.fn();
    render(<FolhaRosto titulo="Bloco II" onContinue={onContinue} />);
    expect(screen.getByText('Bloco II')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Iniciar Bloco II/ }));
    expect(onContinue).toHaveBeenCalled();
  });
});

describe('Toggle', () => {
  it('reflete o estado e dispara onChange com o valor invertido', () => {
    const onChange = jest.fn();
    const { rerender } = render(<Toggle label="Feedback imediato" checked={false} onChange={onChange} />);
    const sw = screen.getByRole('switch', { name: /Feedback imediato/ });
    expect(sw).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(sw);
    expect(onChange).toHaveBeenCalledWith(true);

    rerender(<Toggle label="Feedback imediato" checked onChange={onChange} />);
    expect(screen.getByRole('switch', { name: /Feedback imediato/ })).toHaveAttribute('aria-checked', 'true');
  });
});

describe('AnotacaoField', () => {
  beforeEach(() => window.localStorage.clear());

  it('limita a 100 caracteres e persiste (com debounce, anônimo = localStorage)', async () => {
    jest.useFakeTimers();
    render(<AnotacaoField questaoId="q1" />);
    const ta = screen.getByPlaceholderText(/Anote algo/) as HTMLTextAreaElement;
    expect(ta.maxLength).toBe(100);
    fireEvent.change(ta, { target: { value: 'minha anotação' } });
    await act(async () => { jest.advanceTimersByTime(600); });
    jest.useRealTimers();
    await waitFor(() => expect(storage.getAnotacao('q1')).toBe('minha anotação'));
  });
});

describe('SupportTextPanel — texto de apoio (mídia condicional)', () => {
  it('mostra o conteúdo e permite recolher', () => {
    render(<SupportTextPanel titulo="A vida pública das palavras" conteudo="As palavras têm vida pública..." />);
    expect(screen.getByText(/As palavras têm vida pública/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /A vida pública das palavras/ }));
    expect(screen.queryByText(/As palavras têm vida pública/)).not.toBeInTheDocument();
  });
});

describe('Timer — cronômetro triplo (FR-003)', () => {
  it('exibe Decorrido, Questão e Restante', () => {
    render(
      <Timer totalSecondsRemaining={3600} totalElapsedSeconds={120} questionTimeSeconds={45} />
    );
    expect(screen.getByText('Decorrido')).toBeInTheDocument();
    expect(screen.getByText('Questão')).toBeInTheDocument();
    expect(screen.getByText('Restante')).toBeInTheDocument();
  });

  it('oculta a métrica da questão quando hideQuestionTime está ativo', () => {
    render(
      <Timer
        totalSecondsRemaining={3600}
        totalElapsedSeconds={120}
        questionTimeSeconds={45}
        hideQuestionTime
      />
    );
    expect(screen.queryByText('Questão')).not.toBeInTheDocument();
    expect(screen.getByText('Restante')).toBeInTheDocument();
  });
});

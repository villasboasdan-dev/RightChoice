import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { OptionButton } from '../components/OptionButton';
import { Timer } from '../components/Timer';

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

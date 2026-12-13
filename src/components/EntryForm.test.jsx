// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import EntryForm from './EntryForm.jsx'

// Форма проверяется без Radix/Tailwind: настроение в этой порции не тестируется.
vi.mock('./MoodPicker.jsx', () => ({
  default: () => null,
}))

function setup(props = {}) {
  const onSubmit = props.onSubmit ?? vi.fn().mockResolvedValue(true)
  const view = render(<EntryForm onSubmit={onSubmit} {...props} />)

  return {
    ...view,
    onSubmit,
    user: userEvent.setup(),
    text: screen.getByLabelText('Что запомнилось'),
    difference: screen.getByLabelText(/Чем день отличался/),
    submit: screen.getByRole('button', { name: props.submitLabel ?? 'Сохранить' }),
  }
}

describe('EntryForm: лимиты полей', () => {
  it('ставит maxLength 600 на текст и 140 на отличие', () => {
    const { text, difference } = setup()

    expect(text).toHaveAttribute('maxlength', '600')
    expect(difference).toHaveAttribute('maxlength', '140')
  })
})

describe('EntryForm: пустой текст', () => {
  it('блокирует кнопку при пустом тексте', () => {
    const { submit } = setup()

    expect(submit).toBeDisabled()
  })

  it('блокирует кнопку, если текст состоит только из пробелов и переводов строк', () => {
    const { text, submit } = setup()

    fireEvent.change(text, { target: { value: '   \n\t   ' } })

    expect(submit).toBeDisabled()
  })

  it('разрешает отправку после одного непробельного символа', async () => {
    const { text, submit, user } = setup()

    await user.type(text, 'а')

    expect(submit).toBeEnabled()
  })
})

describe('EntryForm: нормализация перед отправкой', () => {
  it('обрезает пробелы у текста и отличия', async () => {
    const { text, difference, submit, onSubmit, user } = setup()

    fireEvent.change(text, { target: { value: '  Привет  ' } })
    fireEvent.change(difference, { target: { value: '  было  ' } })
    await user.click(submit)

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit).toHaveBeenCalledWith({
      text: 'Привет',
      difference: 'было',
      mood: null,
    })
  })

  it('отправляет пустое отличие как пустую строку', async () => {
    const { text, submit, onSubmit, user } = setup()

    fireEvent.change(text, { target: { value: 'Один момент' } })
    await user.click(submit)

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit).toHaveBeenCalledWith({
      text: 'Один момент',
      difference: '',
      mood: null,
    })
  })
})

describe('EntryForm: ошибка сохранения', () => {
  it('оставляет форму и текст открытыми, если сервер вернул false', async () => {
    const onSubmit = vi.fn().mockResolvedValue(false)
    const { text, submit, user } = setup({ onSubmit })

    fireEvent.change(text, { target: { value: 'Не потерять этот текст' } })
    await user.click(submit)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не удалось сохранить изменения. Попробуйте ещё раз.',
    )
    expect(text).toHaveValue('Не потерять этот текст')
    expect(submit).toBeInTheDocument()
  })
})

describe('EntryForm: режим правки', () => {
  it('заполняет поля из initialEntry и меняет подпись кнопки', () => {
    const { text, difference, submit } = setup({
      initialEntry: {
        text: 'Старый текст',
        difference: 'Старое отличие',
        mood: 'good',
      },
      submitLabel: 'Сохранить изменения',
    })

    expect(text).toHaveValue('Старый текст')
    expect(difference).toHaveValue('Старое отличие')
    expect(submit).toHaveTextContent('Сохранить изменения')
  })
})

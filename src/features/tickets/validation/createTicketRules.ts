import type { Rule } from 'antd/es/form';

export const createTicketRules = {
  title: [{ required: true, whitespace: true, message: 'Vui lòng nhập tiêu đề.' }, { max: 100, message: 'Tiêu đề tối đa 100 ký tự.' }],
  categoryId: [{ required: true, message: 'Vui lòng chọn danh mục.' }],
  description: [{ required: true, whitespace: true, message: 'Vui lòng nhập mô tả.' }, {
    validator: (_, value: unknown) => {
      const length = typeof value === 'string' ? value.trim().length : 0;
      if (length < 10) return Promise.reject(new Error('Mô tả cần ít nhất 10 ký tự.'));
      if (length > 10000) return Promise.reject(new Error('Mô tả tối đa 10000 ký tự.'));
      return Promise.resolve();
    },
  }],
} satisfies Record<string, Rule[]>;

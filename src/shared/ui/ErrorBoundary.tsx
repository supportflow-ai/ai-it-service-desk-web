import { Component } from 'react';
import type { ReactNode } from 'react';
import { Button, Result, Space } from 'antd';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  compact?: boolean;
}

interface ErrorBoundaryState {
  error: Error | null;
}

function isChunkLoadError(error: Error): boolean {
  const text = `${error.name} ${error.message}`;
  return text.includes('Failed to fetch dynamically imported module')
    || text.includes('ChunkLoadError')
    || text.includes('Importing a module script failed');
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  // Error is rendered in the fallback UI; no componentDidCatch so sensitive state is never logged to console.

  private handleReset = () => {
    this.setState({ error: null });
  };

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const chunkError = isChunkLoadError(error);
    const title = chunkError
      ? 'Ứng dụng vừa được cập nhật'
      : (this.props.fallbackTitle ?? 'Đã xảy ra lỗi hiển thị');
    const subTitle = chunkError
      ? 'Vui lòng tải lại trang để nhận phiên bản mới nhất.'
      : 'Thành phần này gặp sự cố ngoài dự kiến. Bạn có thể thử lại hoặc tải lại trang.';

    return (
      <Result
        status="error"
        title={<span role="alert">{title}</span>}
        subTitle={subTitle}
        style={{
          padding: this.props.compact ? 'var(--space-3)' : 'var(--space-6) var(--space-4)',
          overflowWrap: 'anywhere',
        }}
        extra={(
          <Space wrap>
            <Button type="primary" onClick={this.handleReload}>
              Tải lại trang
            </Button>
            {!chunkError && <Button onClick={this.handleReset}>Thử lại</Button>}
          </Space>
        )}
      />
    );
  }
}

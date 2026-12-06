import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { Button, Result } from 'antd';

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

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error is rendered in the fallback UI; avoid logging sensitive state to console.
  }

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
      <div style={{ padding: this.props.compact ? 12 : 32 }}>
        <Result
          status="error"
          title={title}
          subTitle={subTitle}
          extra={[
            <Button key="reload" type="primary" onClick={this.handleReload}>
              Tải lại trang
            </Button>,
            !chunkError ? (
              <Button key="retry" onClick={this.handleReset}>
                Thử lại
              </Button>
            ) : null,
          ]}
        />
      </div>
    );
  }
}

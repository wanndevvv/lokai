import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[LOKAI UI ErrorBoundary]', error, errorInfo);
  }

  handleRecover = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      this.props.onReset();
    } else {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAF8] px-4 py-12 text-[#142318]">
          <div className="lokai-card-rest w-full max-w-md rounded-2xl bg-white p-6 text-center">
            <h1 className="text-xl font-bold text-[#142318]">
              Tampilan mengalami gangguan sementara
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#425446]">
              Terjadi kendala saat merender tampilan (misalnya saat ukuran layar berubah cepat).
              Data analisis Anda tetap aman.
            </p>
            {this.state.error?.message && (
              <p className="mt-3 rounded-[10px] bg-[#FEF2F2] px-3 py-2 font-mono text-xs text-[#B91C1C]">
                {this.state.error.message}
              </p>
            )}
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={this.handleRecover}
                className="lokai-btn-primary inline-flex min-h-[44px] items-center px-5 text-sm font-semibold"
              >
                Kembali ke Aplikasi
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex min-h-[44px] items-center rounded-[10px] bg-[#F1F6EE] px-4 text-sm font-semibold text-[#142318] hover:bg-[#DCEFC4]"
              >
                Muat Ulang
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default function AuthLayout({ title, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f5f6fa] px-4">
      <div className="w-full max-w-md rounded-2xl bg-[#202127] p-8 shadow-xl">

        <h1 className="mb-8 text-center text-2xl font-bold text-white">
          {title}
        </h1>

        {children}

      </div>
    </div>
  );
}
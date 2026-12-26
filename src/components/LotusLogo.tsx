export function LotusLogo({
  className = "h-7 w-9",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 48 34"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Center petal */}
      <path
        d="M24 3C20.1 8.5 18.8 14.8 19.6 21.8C20.1 25.1 21.8 27.6 24 29C26.2 27.6 27.9 25.1 28.4 21.8C29.2 14.8 27.9 8.5 24 3Z"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Inner left petal */}
      <path
        d="M21.8 27.8C17.2 25.6 13.6 21.4 11.4 15.6C10.5 13.1 10.1 10.7 10.2 8.7C14.1 10.5 17.4 13.9 19.5 18.6"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Inner right petal */}
      <path
        d="M26.2 27.8C30.8 25.6 34.4 21.4 36.6 15.6C37.5 13.1 37.9 10.7 37.8 8.7C33.9 10.5 30.6 13.9 28.5 18.6"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Outer left petal */}
      <path
        d="M20.2 28.7C14.2 28.9 8.4 26.8 4.4 22.8C3.6 22 3.2 21.2 3 20.4C6.8 19.6 10.4 20.2 13.6 21.8"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Outer right petal */}
      <path
        d="M27.8 28.7C33.8 28.9 39.6 26.8 43.6 22.8C44.4 22 44.8 21.2 45 20.4C41.2 19.6 37.6 20.2 34.4 21.8"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

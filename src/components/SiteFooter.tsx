export default function SiteFooter() {
  return (
    <footer className="mt-auto py-6 bg-gray-50 border-t">
      <div className="container mx-auto px-4 text-center text-sm text-gray-600">
        <p>© {new Date().getFullYear()} Red Sea Bridge Festival. All rights reserved.</p>
      </div>
    </footer>
  );
}

import { Link, useParams } from "react-router";

const BookDetailsPage = () => {
	const { bookId } = useParams<"bookId">();

	return (
		<section>
			<h1>Book Details</h1>
			<p>Request book ID: {bookId}</p>
			<p>Book details are not available yet.</p>

			<Link to="/library">Back to library</Link>
		</section>
	);
};

export default BookDetailsPage;

import { Link, useParams } from "react-router";

const EditBookPage = () => {
	const { bookId } = useParams<"bookId">();

	return (
		<section>
			<h1>Edit book</h1>
			<p>Request Book ID: {bookId}</p>
			<p>Book editing is not available yet.</p>

			<Link to={`/library/${bookId}`}>Back to book details</Link>
		</section>
	);
};

export default EditBookPage;

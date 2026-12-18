export type HardcoverBookDocument = {
	id?: string | number;
	title?: string;
	alternative_titles?: string[];
	subtitle?: string;
	author_names?: string[];
	description?: string;
	pages?: number;
	release_year?: number;
	release_date?: string;
	rating?: number;
	ratings_count?: number;
	image?: {
		url?: string;
	};
	isbns?: string[];
	moods?: string[];
	genres?: string[];
	tags?: string[];
	compilation?: boolean;
	users_count?: number;
	series_names?: string[];
	featured_series_position?: number;
	featured_series?: {
		position?: number;
		details?: string;
		series?: {
			id?: number;
			name?: string;
			primary_books_count?: number;
		};
	};
};

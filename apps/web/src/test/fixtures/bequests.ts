const body = (text: string) => [
	{
		_key: "paragraph",
		_type: "block",
		style: "normal",
		markDefs: [],
		children: [{ _key: "text", _type: "span", text, marks: [] }],
	},
];

export const booklet = {
	_type: "downloadItem",
	_key: "booklet",
	title: "Bequest booklet",
	differentByCountry: ["resource"],
	url: "https://example.org/old.pdf",
	urlAU: "https://example.org/au.pdf",
	urlNZ: "https://example.org/nz.pdf",
};
export const downloads = {
	_key: "downloads",
	_type: "downloadListSection",
	navigationLabel: "Booklet",
	headline: "Download the booklet",
	downloads: [booklet],
};
export const opening = {
	_key: "title",
	_type: "pageTitle",
	navigationLabel: "Overview",
	differentByCountry: ["headline"],
	headline: "Previous headline",
	headlineAU: "Leave a gift in your will",
};
export const bequests = {
	_id: "bequests",
	_type: "page",
	title: "Bequests",
	slug: { _type: "slug", current: "bequests" },
	publishingScope: ["AU", "NZ"],
	differentByCountry: ["browserTitle", "description"],
	browserTitle: "Previous title",
	browserTitleAU: "Bequests in Australia",
	browserTitleNZ: " ",
	description: "Previous description",
	descriptionAU: "Australian bequest guide",
	sections: [
		opening,
		{ _key: "menu", _type: "sectionNavigation" },
		{
			_key: "guide",
			_type: "richTextSection",
			navigationLabel: "Guidance",
			body: body("Discuss your plans with your family and solicitor."),
		},
		downloads,
		{
			_key: "australia",
			_type: "richTextSection",
			navigationLabel: "Australian resources",
			showOn: "AU",
			body: body("Australian resources"),
		},
		{
			_key: "contact",
			_type: "actionSection",
			differentByCountry: ["headline", "primaryAction"],
			headlineAU: "Contact our Australian office",
			headlineNZ: "Contact our New Zealand office",
			primaryActionAU: {
				_type: "homepageNavigationLink",
				label: "Contact AU",
				href: "#dh-contact",
			},
			primaryActionNZ: {
				_type: "homepageNavigationLink",
				label: "Contact NZ",
				href: "#dh-contact",
			},
		},
	],
};

USE movie_reservation;

-- Add more movies
INSERT INTO movies (title, description, duration_min, poster_url, rating, language, release_date) VALUES
('The Dark Knight', 'When the menace known as the Joker wreaks havoc and chaos on the people of Gotham, Batman must accept one of the greatest psychological and physical tests of his ability to fight injustice.', 152, 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=400', 9.0, 'English', '2008-07-18'),
('Inception', 'A thief who steals corporate secrets through the use of dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O.', 148, 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=400', 8.8, 'English', '2010-07-16'),
('Interstellar', 'A team of explorers travel through a wormhole in space in an attempt to ensure humanity survival.', 169, 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=400', 8.6, 'English', '2014-11-07'),
('The Matrix', 'A computer hacker learns from mysterious rebels about the true nature of his reality and his role in the war against its controllers.', 136, 'https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?w=400', 8.7, 'English', '1999-03-31'),
('Pulp Fiction', 'The lives of two mob hitmen, a boxer, a gangster and his wife, and a pair of diner bandits intertwine in four tales of violence and redemption.', 154, 'https://images.unsplash.com/photo-1594909122845-11baa439b7bf?w=400', 8.9, 'English', '1994-10-14'),
('The Shawshank Redemption', 'Two imprisoned men bond over a number of years, finding solace and eventual redemption through acts of common decency.', 142, 'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=400', 9.3, 'English', '1994-09-22'),
('Spirited Away', 'During her family move to the suburbs, a sullen 10-year-old girl wanders into a world ruled by gods, witches, and spirits, and where humans are changed into beasts.', 125, 'https://images.unsplash.com/photo-1578632738980-23055589ee99?w=400', 8.6, 'Japanese', '2001-07-20'),
('Parasite', 'Greed and class discrimination threaten the newly formed symbiotic relationship between the wealthy Park family and the destitute Kim clan.', 132, 'https://images.unsplash.com/photo-1598897349489-3d0088cb4752?w=400', 8.6, 'Korean', '2019-05-30'),
('The Godfather', 'The aging patriarch of an organized crime dynasty transfers control of his clandestine empire to his reluctant son.', 175, 'https://images.unsplash.com/photo-1533928298208-27ff66555d8d?w=400', 9.2, 'English', '1972-03-24'),
('Gladiator', 'A former Roman General sets out to exact vengeance against the corrupt emperor who murdered his family and sent him into slavery.', 155, 'https://images.unsplash.com/photo-1512428559087-560fa5ceab42?w=400', 8.5, 'English', '2000-05-05'),
('Joker', 'In Gotham City, mentally troubled comedian Arthur Fleck is disregarded and mistreated by society. He then embarks on a downward spiral of revolution and bloody crime.', 122, 'https://images.unsplash.com/photo-1509248961158-e54f6934749c?w=400', 8.4, 'English', '2019-10-04'),
('The Lion King', 'A Young lion prince is cast out of his pride by his cruel uncle, who claims he killed his father. While the uncle rules with an iron paw, the prince grows up beyond the Savannah.', 88, 'https://images.unsplash.com/photo-1543049199-3b561fa088b2?w=400', 8.5, 'English', '1994-06-15'),
('Dune', 'A noble family becomes embroiled in a war for control over the galaxy most valuable asset while its heir becomes troubled by visions of a dark future.', 155, 'https://images.unsplash.com/photo-1506466010722-395aa2bef877?w=400', 8.0, 'English', '2021-10-22'),
('Blade Runner 2049', 'A young Blade Runner discovery of a long-buried secret leads him to track down former Blade Runner Rick Deckard, who has been missing for thirty years.', 164, 'https://images.unsplash.com/photo-1620121692029-d088224efc74?w=400', 8.0, 'English', '2017-10-06'),
('Avengers: Endgame', 'After the devastating events of Infinity War, the universe is in ruins. With the help of remaining allies, the Avengers assemble once more in order to restore order to the universe.', 181, 'https://images.unsplash.com/photo-1560169897-bb334ee5b3e5?w=400', 8.4, 'English', '2019-04-26');

-- Link to Genres (Assumes Action=1, Drama=2, Comedy=3, Sci-Fi=4, etc from seed.sql)
INSERT INTO movie_genres (movie_id, genre_id)
SELECT m.id, g.id FROM movies m, genres g 
WHERE (m.title = 'The Dark Knight' AND g.name IN ('Action', 'Thriller'))
   OR (m.title = 'Inception' AND g.name IN ('Action', 'Sci-Fi'))
   OR (m.title = 'Interstellar' AND g.name IN ('Sci-Fi', 'Drama'))
   OR (m.title = 'The Matrix' AND g.name IN ('Action', 'Sci-Fi'))
   OR (m.title = 'Pulp Fiction' AND g.name IN ('Drama', 'Thriller'))
   OR (m.title = 'The Shawshank Redemption' AND g.name IN ('Drama'))
   OR (m.title = 'Spirited Away' AND g.name IN ('Animation', 'Fantasy'))
   OR (m.title = 'Parasite' AND g.name IN ('Drama', 'Thriller'))
   OR (m.title = 'The Godfather' AND g.name IN ('Drama'))
   OR (m.title = 'Gladiator' AND g.name IN ('Action', 'Drama'))
   OR (m.title = 'Joker' AND g.name IN ('Drama', 'Thriller'))
   OR (m.title = 'The Lion King' AND g.name IN ('Animation', 'Adventure'))
   OR (m.title = 'Dune' AND g.name IN ('Sci-Fi', 'Adventure'))
   OR (m.title = 'Blade Runner 2049' AND g.name IN ('Sci-Fi', 'Action'))
   OR (m.title = 'Avengers: Endgame' AND g.name IN ('Action', 'Sci-Fi'));

-- Add some schedules for these new movies (for today and tomorrow)
INSERT INTO schedules (movie_id, theater_id, start_time, end_time, price)
SELECT 
    m.id, 
    (SELECT id FROM theaters ORDER BY RAND() LIMIT 1),
    DATE_ADD(CURDATE(), INTERVAL d DAY) + INTERVAL (10 + (m.id % 12)) HOUR,
    DATE_ADD(CURDATE(), INTERVAL d DAY) + INTERVAL (12 + (m.id % 12)) HOUR,
    15.00
FROM movies m
CROSS JOIN (SELECT 0 AS d UNION SELECT 1 UNION SELECT 2) days
WHERE m.id > 5; -- Only for the new ones
